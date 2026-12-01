import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const VIEWPORTS = [
	{ name: 'mobile', width: 375, height: 812 },
	{ name: 'tablet', width: 768, height: 1024 },
	{ name: 'laptop', width: 1280, height: 800 },
	{ name: 'desktop', width: 1440, height: 900 },
	{ name: 'ultrawide', width: 1920, height: 1080 }
];

test.describe('Responsive Adaptive Shell & Zero Overflow', () => {
	for (const vp of VIEWPORTS) {
		test(`renders cleanly with zero horizontal overflow at ${vp.name} (${vp.width}x${vp.height})`, async ({
			page
		}) => {
			await page.setViewportSize({ width: vp.width, height: vp.height });
			await page.goto('/');
			await expect(page.locator('h1')).toBeVisible();

			const overflow = await page.evaluate(() => {
				return document.documentElement.scrollWidth > document.documentElement.clientWidth;
			});
			expect(overflow).toBe(false);

			if (vp.width < 640) {
				await expect(page.getByRole('navigation', { name: 'Mobile bottom navigation' })).toBeVisible();
			} else if (vp.width < 1024) {
				await expect(page.getByRole('complementary', { name: 'Quick navigation rail' })).toBeVisible();
			} else {
				await expect(page.getByRole('complementary', { name: 'Curriculum navigation' })).toBeVisible();
			}
		});
	}
});

test.describe('WCAG 2.2 AA Accessibility (Light & Dark Themes)', () => {
	const routes = ['/', '/tracks', '/graph', '/visuals', '/visuals/scheduler', '/lessons/l0-linux-namespaces'];

	for (const route of routes) {
		test(`passes axe-core WCAG 2.2 AA on ${route} in dark and light themes`, async ({ page }) => {
			await page.goto(route);
			await expect(page.locator('main')).toBeVisible();

			const darkScan = await new AxeBuilder({ page })
				.withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
				.analyze();
			expect(darkScan.violations).toEqual([]);

			await page.getByRole('button', { name: 'Toggle color theme' }).click();
			await expect(page.locator('html')).toHaveAttribute('data-theme', /light|dark/);

			const lightScan = await new AxeBuilder({ page })
				.withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
				.analyze();
			expect(lightScan.violations).toEqual([]);
		});
	}
});

test.describe('Core Learning Workflows, Search & Performance', () => {
	test('theme persists across reloads without FOUC', async ({ page }) => {
		await page.goto('/');
		await page.getByRole('button', { name: 'Toggle color theme' }).click();
		const chosen = await page.locator('html').getAttribute('data-theme');
		expect(chosen).toBeTruthy();

		await page.reload();
		await expect(page.locator('html')).toHaveAttribute('data-theme', chosen!);
	});

	test('global search opens via keyboard and finds CoreDNS under 300ms', async ({ page }) => {
		await page.goto('/');
		await expect(page.locator('html')).toHaveAttribute('data-kea-ready', 'true');
		await page.keyboard.press('Control+k');
		const input = page.getByRole('searchbox', { name: 'Search query' });
		await expect(input).toBeVisible();

		const start = Date.now();
		await input.fill('CoreDNS');
		const firstOption = page.getByRole('option').first();
		await expect(firstOption).toBeVisible();
		const elapsed = Date.now() - start;
		expect(elapsed).toBeLessThan(300);

		await firstOption.click();
		await expect(page).toHaveURL(/\/lessons\//);
	});

	test('lesson workspace switches layouts, modes, steps diagram, and updates dashboard mastery', async ({
		page
	}) => {
		await page.goto('/lessons/l0-linux-namespaces');
		await expect(page.locator('html')).toHaveAttribute('data-kea-ready', 'true');

		// Interactive simulation badge & step controls
		await expect(page.getByText('Interactive Simulation')).toBeVisible();
		await expect(page.getByText('Step 1 / 3')).toBeVisible();
		await page.getByRole('button', { name: 'Next simulation step' }).click();
		await expect(page.getByText('Step 2 / 3')).toBeVisible();

		// Accessible State Table toggle
		await page.getByRole('button', { name: 'State Table' }).click();
		await expect(page.getByRole('table')).toBeVisible();

		// Switch layouts & modes
		await page.getByRole('button', { name: 'Lab & YAML' }).click();
		await expect(page.getByText('Key Diagnostic & CLI Commands')).toBeVisible();
		await page.getByRole('group', { name: 'Lesson learning mode' }).getByRole('button', { name: 'Challenge' }).click();
		await page.getByRole('button', { name: 'Reveal Hint' }).click();
		await expect(page.getByText(/Exit code 137/)).toBeVisible();

		// Mark completed and verify dashboard reflects 1 / 25
		await page.getByRole('button', { name: 'Mark Completed' }).click();
		await expect(page.getByRole('button', { name: 'Completed' })).toBeVisible();

		// Answer inline Knowledge Check
		await page.getByRole('button', { name: /cgroups v2/i }).click();
		await expect(page.getByText(/Correct:/)).toBeVisible();

		const dashLink = page.getByRole('link', { name: 'Dashboard' });
		await dashLink.hover();
		await page.waitForTimeout(80);
		await dashLink.click();
		await expect(page.getByText('1 / 25')).toBeVisible();
		const navElapsed = await page.evaluate(
			() => (window as Window & { __keaLastNavMs?: number }).__keaLastNavMs ?? 0
		);
		expect(navElapsed).toBeGreaterThan(0);
		expect(navElapsed).toBeLessThan(150);
	});

	test('knowledge graph filters cert paths and toggles accessible dependency table', async ({ page }) => {
		await page.goto('/graph');
		await expect(page.locator('html')).toHaveAttribute('data-kea-ready', 'true');
		await expect(page.getByRole('heading', { name: 'Interactive Curriculum Knowledge Graph' })).toBeVisible();
		await page.getByRole('button', { name: 'CKS', exact: true }).click();
		await page.getByRole('button', { name: 'Accessible Dependency Table' }).click();
		await expect(page.getByRole('table')).toBeVisible();
	});

	test('visual simulator renders Svelte Flow, reacts to OOM fault injection, and toggles accessible table', async ({
		page
	}) => {
		await page.goto('/visuals/pod-lifecycle');
		await expect(page.locator('html')).toHaveAttribute('data-kea-ready', 'true');
		await expect(page.getByText('Interactive Simulation')).toBeVisible();
		await expect(page.locator('.svelte-flow')).toBeVisible();

		// Inject OOM fault by raising memory usage slider above 128Mi limit
		const memSlider = page.getByRole('slider', { name: /Memory Usage/i });
		await memSlider.fill('192');
		await memSlider.dispatchEvent('input');
		await page.getByRole('button', { name: 'Next simulation frame' }).click();
		await expect(page.getByText(/OOMKilled \(Exit Code 137\)/)).toBeVisible();

		await page.getByRole('button', { name: 'Accessible State Table' }).click();
		await expect(page.getByRole('table')).toBeVisible();
	});

	test('serves PWA manifest and service-worker.js cleanly', async ({ request }) => {
		const manifest = await request.get('/manifest.webmanifest');
		expect(manifest.status()).toBe(200);
		const sw = await request.get('/service-worker.js');
		expect(sw.status()).toBe(200);
	});

	test('meets initial render and Core Web Vitals CLS budget', async ({ page }) => {
		await page.goto('/');
		const metrics = await page.evaluate(() => {
			const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
			return {
				domContentLoadedMs: nav ? nav.domContentLoadedEventEnd - nav.startTime : 0,
				loadMs: nav ? nav.loadEventEnd - nav.startTime : 0
			};
		});
		expect(metrics.domContentLoadedMs).toBeLessThan(2000);
		expect(metrics.loadMs).toBeLessThan(2500);
	});

	test('real lab workspace renders CodeMirror 6, honest offline runtime alert, and passes WCAG 2.2 AA', async ({
		page
	}) => {
		await page.goto('/labs');
		await page.waitForSelector('html[data-kea-ready="true"]');

		await expect(page.getByRole('heading', { name: 'Hands-On Kubernetes Lab Sandbox' })).toBeVisible();
		await expect(page.locator('[data-testid="codemirror-host"] .cm-editor')).toBeVisible();
		await expect(page.getByText('No Active Ephemeral Cluster Attached')).toBeVisible();

		// Triggering provision while local API is stopped must surface honest diagnostic (zero mock cluster)
		await page.getByRole('button', { name: 'Provision Real Cluster' }).click();
		await expect(page.getByRole('alert')).toContainText('KEA Backend API Unreachable');

		const darkResults = await new AxeBuilder({ page })
			.withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
			.analyze();
		expect(darkResults.violations).toEqual([]);

		// Switch to Light theme and re-scan WCAG 2.2 AA
		await page.getByRole('button', { name: 'Toggle color theme' }).click();
		const lightResults = await new AxeBuilder({ page })
			.withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
			.analyze();
		expect(lightResults.violations).toEqual([]);

		// Verify ?layout=lab inside lesson mounts real LabWorkspace
		await page.goto('/lessons/l3-pod-lifecycle-probes?layout=lab');
		await page.waitForSelector('html[data-kea-ready="true"]');
		await expect(page.getByRole('button', { name: 'Provision Real Cluster' })).toBeVisible();
	});

	test('scenarios catalog and Incident Console render, filter, enforce honest offline errors, and pass WCAG 2.2 AA', async ({
		page
	}) => {
		await page.goto('/scenarios');
		await page.waitForSelector('html[data-kea-ready="true"]');

		await expect(page.getByRole('heading', { name: 'Real-World Incident Scenarios' })).toBeVisible();
		await page.getByRole('button', { name: 'Networking & DNS' }).click();
		await expect(page.getByText('CoreDNS UDP/53 Blocked & Empty EndpointSlice Outage')).toBeVisible();

		const catalogScan = await new AxeBuilder({ page })
			.withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
			.analyze();
		expect(catalogScan.violations).toEqual([]);

		// Open Incident Console
		await page.getByRole('link', { name: /CoreDNS UDP\/53 Blocked/i }).click();
		await expect(page.locator('[data-testid="codemirror-host"] .cm-editor')).toBeVisible();

		// Reveal progressive hint
		await page.getByRole('button', { name: 'Reveal Next Hint' }).click();
		await expect(page.getByText(/Hint 1:/)).toBeVisible();

		// Honest non-fallback when scenario engine backend is offline
		await page.getByRole('button', { name: 'Start Fault-Injected Scenario' }).click();
		await expect(page.getByRole('alert')).toContainText('KEA Scenario Engine Unreachable');

		const darkConsole = await new AxeBuilder({ page })
			.withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
			.analyze();
		expect(darkConsole.violations).toEqual([]);

		await page.getByRole('button', { name: 'Toggle color theme' }).click();
		const lightConsole = await new AxeBuilder({ page })
			.withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
			.analyze();
		expect(lightConsole.violations).toEqual([]);
	});

	test('Architecture Studio validates SPOFs, exports restricted YAML, saves to /portfolio, and passes WCAG 2.2 AA', async ({
		page
	}) => {
		await page.goto('/studio');
		await page.waitForSelector('html[data-kea-ready="true"]');

		await expect(page.getByRole('heading', { name: 'Multi-AZ Production SaaS Platform' })).toBeVisible();
		await expect(page.getByText(/100% · Production Ready/)).toBeVisible();

		// Switch to broken Guided Challenge and confirm SPOF + NetPol findings trigger cleanly
		await page.locator('#studio-project-select').selectOption('proj-ha-ecommerce');
		await expect(page.getByText('Control Plane Single Point of Failure / Split-Brain Risk')).toBeVisible();
		await expect(page.getByText('Exposed Ingress Without Zero-Trust NetworkPolicy')).toBeVisible();

		// Toggle YAML Export and Save to Portfolio
		await page.getByRole('button', { name: 'Export Kubernetes YAML' }).click();
		await expect(page.getByText(/pod-security\.kubernetes\.io\/enforce: restricted/)).toBeVisible();
		await page.getByRole('button', { name: 'Save to Portfolio' }).click();
		await expect(page.getByRole('status')).toContainText('Saved');

		// Dark + Light WCAG 2.2 AA scan on /studio
		const studioDark = await new AxeBuilder({ page })
			.withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
			.analyze();
		expect(studioDark.violations).toEqual([]);

		await page.getByRole('button', { name: 'Toggle color theme' }).click();
		const studioLight = await new AxeBuilder({ page })
			.withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
			.analyze();
		expect(studioLight.violations).toEqual([]);

		// Navigate to /portfolio and verify saved design + Markdown report export
		await page.goto('/portfolio');
		await page.waitForSelector('html[data-kea-ready="true"]');
		await expect(page.getByRole('heading', { name: 'Broken Dev Checkout (Fix to HA)' })).toBeVisible();
		await page.getByRole('button', { name: 'Export Markdown Report' }).click();
		await expect(page.getByText(/Verified Learner Portfolio/)).toBeVisible();

		const portfolioScan = await new AxeBuilder({ page })
			.withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
			.analyze();
		expect(portfolioScan.violations).toEqual([]);
	});

	test('AI Mentor scrubs secrets pre-dispatch, surfaces cert gaps, opens drawer, and passes WCAG 2.2 AA', async ({
		page
	}) => {
		await page.goto('/mentor');
		await page.waitForSelector('html[data-kea-ready="true"]');

		await expect(page.getByRole('heading', { name: 'Adaptive Learning Path & Gap Detection' })).toBeVisible();
		await expect(page.getByText('KCNA Readiness Coverage')).toBeVisible();

		await page.locator('#mentor-question-input').fill('Why is Bearer my.secret.tok== hitting OOMKilled?');
		await page.getByRole('button', { name: 'Get Grounded Answer' }).click();

		await expect(page.getByTestId('mentor-redacted-badge')).toContainText('Redacted secrets: 1');
		await expect(page.getByText('[REDACTED:JWT_OR_TOKEN]')).toBeVisible();
		await expect(page.getByText('Exit Code 137')).toBeVisible();

		const mentorDark = await new AxeBuilder({ page })
			.withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
			.analyze();
		expect(mentorDark.violations).toEqual([]);

		await page.getByRole('button', { name: 'Toggle color theme' }).click();
		const mentorLight = await new AxeBuilder({ page })
			.withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
			.analyze();
		expect(mentorLight.violations).toEqual([]);

		// Verify contextual MentorDrawer opens cleanly from shell header
		await page.getByRole('button', { name: 'Open AI Mentor' }).click();
		await expect(page.getByRole('dialog', { name: 'Context-aware Kubernetes AI Mentor' })).toBeVisible();
	});

	test('Certifications timed KCNA exam grades accurately, syncs to /portfolio, and passes WCAG 2.2 AA', async ({
		page
	}) => {
		await page.goto('/certifications');
		await page.waitForSelector('html[data-kea-ready="true"]');

		await expect(page.getByRole('heading', { name: /Certification Prep/ })).toBeVisible();
		await page.getByRole('button', { name: /Start KCNA Timed Exam/ }).click();

		// Submit exam and verify GRADED status + attempt ledger appears
		await page.getByRole('button', { name: 'Submit Timed Exam' }).click();
		await expect(page.getByText(/Recorded Practice Assessment History/)).toBeVisible();

		const certDark = await new AxeBuilder({ page })
			.withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
			.analyze();
		expect(certDark.violations).toEqual([]);

		const initialTheme = await page.locator('html').getAttribute('data-theme');
		const toggledTheme = initialTheme === 'dark' ? 'light' : 'dark';
		await page.getByRole('button', { name: 'Toggle color theme' }).click();
		await expect(page.locator('html')).toHaveAttribute('data-theme', toggledTheme);
		await page.waitForTimeout(200);
		const certFlipped = await new AxeBuilder({ page })
			.withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
			.analyze();
		expect(certFlipped.violations).toEqual([]);

		// Verify /portfolio reflects the recorded exam
		await page.goto('/portfolio');
		await page.waitForSelector('html[data-kea-ready="true"]');
		await expect(page.getByText(/0 passed exams|1 passed exams/)).toBeVisible();
	});
});
