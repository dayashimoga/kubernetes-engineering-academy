<script lang="ts">
	import { onMount } from 'svelte';
	import { Award, CheckCircle2, Compass, Download, Layers, RefreshCw } from 'lucide-svelte';
	import { fetchScenarioAttempts, type ScenarioAttempt } from '#lib/api/scenarios.ts';
	import { loadLocalSavedDesigns, type SavedPortfolioDesign } from '#lib/api/studio.ts';
	import { TRACKS } from '#lib/data/curriculum.ts';
	import { loadLocalExamAttempts, type GradedExamAttempt } from '#lib/exams/engine.ts';
	import { learningState } from '#lib/stores/learning.svelte.ts';

	let savedDesigns = $state<SavedPortfolioDesign[]>([]);
	let examAttempts = $state<GradedExamAttempt[]>([]);
	let attempts = $state<ScenarioAttempt[]>([]);
	let loadingRemote = $state(false);
	let exportedMarkdown = $state('');

	async function syncPortfolio() {
		savedDesigns = loadLocalSavedDesigns();
		examAttempts = loadLocalExamAttempts();
		loadingRemote = true;
		try {
			const res = await fetchScenarioAttempts();
			attempts = res.attempts;
		} catch {
			// Backend offline: keep local persisted state cleanly without faking attempts
			attempts = [];
		} finally {
			loadingRemote = false;
		}
	}

	function generatePortfolioMarkdown() {
		const passedScenarios = attempts.filter((a) => a.passed);
		const lines = [
			'# Kubernetes Engineering Academy — Verified Learner Portfolio',
			'',
			`- **Lessons Completed**: ${learningState.completedIds.length} / ${learningState.totalLessons} (${learningState.masteryPercent}%)`,
			`- **Verified Passing Scenarios**: ${passedScenarios.length}`,
			`- **Saved Architecture Designs**: ${savedDesigns.length}`,
			'',
			'## Curriculum Mastery by Track',
			...TRACKS.map((t) => {
				const p = learningState.trackProgress(t.id);
				const pct = p.total > 0 ? Math.round((p.completed / p.total) * 100) : 0;
				return `- **${t.code}: ${t.title}** — ${p.completed}/${p.total} (${pct}%)`;
			}),
			'',
			'## Saved Architecture Blueprints',
			...(savedDesigns.length > 0
				? savedDesigns.map(
						(d) =>
							`- **${d.design.title}** (${d.design.profile}) — Score: ${d.report.score}% (${d.report.productionReady ? 'Production Ready' : 'Needs Hardening'})`
					)
				: ['- No saved architectures yet. Design one in Architecture Studio (`/studio`).'])
		];
		exportedMarkdown = lines.join('\n');
	}

	onMount(() => {
		void syncPortfolio();
	});
</script>

<svelte:head>
	<title>Engineering Portfolio — KEA</title>
</svelte:head>

<div class="mx-auto max-w-[1600px] space-y-6">
	<header class="flex flex-wrap items-end justify-between gap-4">
		<div>
			<div class="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1 text-xs font-semibold text-[var(--accent-primary)]">
				<Award class="h-3.5 w-3.5" aria-hidden="true" />
				<span>Verifiable Kubernetes Engineering Portfolio</span>
			</div>
			<h1 class="mt-2 text-2xl sm:text-3xl font-bold tracking-tight">Skill Mastery &amp; Architecture Portfolio</h1>
			<p class="mt-1 max-w-3xl text-sm text-[var(--text-secondary)]">
				Consolidates your track progress across T0–T10, server-graded incident scenarios, and validated
				Architecture Studio topologies.
			</p>
		</div>

		<div class="flex flex-wrap items-center gap-2">
			<button
				type="button"
				onclick={syncPortfolio}
				disabled={loadingRemote}
				class="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs font-semibold hover:border-[var(--accent-primary)]"
			>
				<RefreshCw class="h-3.5 w-3.5 {loadingRemote ? 'animate-spin' : ''}" aria-hidden="true" />
				<span>Sync Telemetry</span>
			</button>

			<button
				type="button"
				onclick={generatePortfolioMarkdown}
				class="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-4 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-primary-hover)]"
			>
				<Download class="h-3.5 w-3.5" aria-hidden="true" />
				<span>Export Markdown Report</span>
			</button>
		</div>
	</header>

	<!-- Top KPI Summary Cards -->
	<div class="grid gap-4 sm:grid-cols-3">
		<div class="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
			<p class="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">Curriculum Completion</p>
			<p class="mt-1 text-2xl font-bold text-[var(--text-primary)]">
				{learningState.completedIds.length} / {learningState.totalLessons}
			</p>
			<p class="mt-1 text-xs text-[var(--accent-primary)] font-semibold">{learningState.masteryPercent}% mastery</p>
		</div>

		<div class="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
			<p class="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">Architecture Designs</p>
			<p class="mt-1 text-2xl font-bold text-[var(--text-primary)]">{savedDesigns.length}</p>
			<p class="mt-1 text-xs text-[var(--text-secondary)]">
				{savedDesigns.filter((d) => d.report.productionReady).length} production-ready verified
			</p>
		</div>

		<div class="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
			<p class="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">Exams &amp; Scenarios</p>
			<p class="mt-1 text-2xl font-bold text-[var(--text-primary)]">
				{examAttempts.filter((e) => e.passed).length} passed exams
			</p>
			<p class="mt-1 text-xs text-[var(--text-secondary)]">
				{attempts.filter((a) => a.passed).length} / {attempts.length} live cluster scenarios passed
			</p>
		</div>
	</div>

	<!-- Saved Architecture Studio Blueprints -->
	<section aria-label="Saved architecture designs" class="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
		<div class="flex items-center justify-between gap-2">
			<h2 class="text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
				<Layers class="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
				<span>Saved Architecture Studio Topologies</span>
			</h2>
			<a href="/studio" class="text-xs font-semibold text-[var(--accent-primary)] hover:underline">
				Open Architecture Studio
			</a>
		</div>

		{#if savedDesigns.length === 0}
			<div class="rounded-xl border border-dashed border-[var(--border-strong)] p-6 text-center text-xs text-[var(--text-secondary)]">
				No architectures saved yet. Open <a href="/studio" class="font-semibold text-[var(--accent-primary)] underline">Architecture Studio</a> to validate and save a topology.
			</div>
		{:else}
			<div class="grid gap-4 md:grid-cols-2">
				{#each savedDesigns as entry}
					<div class="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 space-y-2">
						<div class="flex items-center justify-between gap-2">
							<h3 class="text-sm font-bold text-[var(--text-primary)]">{entry.design.title}</h3>
							<span
								class="rounded-full px-2.5 py-0.5 text-[11px] font-bold {entry.report.productionReady
									? 'bg-[var(--status-success)]/15 text-[var(--status-success)]'
									: 'bg-[var(--status-warn)]/15 text-[var(--status-warn)]'}"
							>
								Score {entry.report.score}%
							</span>
						</div>
						<p class="text-xs text-[var(--text-secondary)]">
							Profile: <code>{entry.design.profile}</code> · {entry.design.nodes.length} nodes ·
							{entry.report.totalCpuCores} vCPU / {entry.report.totalMemoryGi} GiB (~${entry.report.estimatedMonthlyUsd}/mo)
						</p>
					</div>
				{/each}
			</div>
		{/if}
	</section>

	<!-- Curriculum Track Mastery Breakdown -->
	<section aria-label="Track mastery breakdown" class="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-3">
		<h2 class="text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
			<Compass class="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
			<span>Track-by-Track Mastery (T0–T10)</span>
		</h2>
		<div class="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
			{#each TRACKS as track}
				{@const p = learningState.trackProgress(track.id)}
				{@const pct = p.total > 0 ? Math.round((p.completed / p.total) * 100) : 0}
				<a
					href={`/tracks/${track.id}`}
					class="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 hover:border-[var(--accent-primary)]"
				>
					<div class="flex items-center justify-between text-xs font-bold">
						<span>{track.code}: {track.title}</span>
						<span class="text-[var(--accent-primary)]">{p.completed}/{p.total}</span>
					</div>
					<div class="mt-2 h-1.5 w-full rounded-full bg-[var(--bg-canvas)] overflow-hidden">
						<div class="h-full bg-[var(--accent-primary)]" style={`width: ${pct}%`}></div>
					</div>
				</a>
			{/each}
		</div>
	</section>

	{#if exportedMarkdown}
		<section aria-label="Exported markdown summary" class="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-2">
			<div class="flex items-center gap-2 text-sm font-bold text-[var(--status-success)]">
				<CheckCircle2 class="h-4 w-4" aria-hidden="true" />
				<span>Generated Portfolio Markdown Summary</span>
			</div>
			<pre class="whitespace-pre-wrap break-words rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 font-mono text-xs text-[var(--text-primary)]">{exportedMarkdown}</pre>
		</section>
	{/if}
</div>
