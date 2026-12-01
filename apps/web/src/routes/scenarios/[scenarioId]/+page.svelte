<script lang="ts">
	import {
		AlertTriangle,
		ArrowLeft,
		CheckCircle2,
		ExternalLink,
		HelpCircle,
		Play,
		ShieldCheck,
		Trash2,
		XCircle
	} from 'lucide-svelte';
	import { LabApiError, applySessionManifest, deleteLabSession, type LabSession, type ProblemDetail } from '#lib/api/labs.ts';
	import { gradeScenario, startScenario, type GradeScenarioResponse } from '#lib/api/scenarios.ts';
	import LabTerminal from '#lib/components/LabTerminal.svelte';
	import YamlEditor from '#lib/components/YamlEditor.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	let hintIndex = $state(0);
	let fixYaml = $state('');
	let session = $state<LabSession | undefined>(undefined);
	let terminalToken = $state<string | undefined>(undefined);
	let injectedFaults = $state<string[]>([]);
	let busy = $state<'start' | 'apply' | 'grade' | 'teardown' | null>(null);
	let problem = $state<ProblemDetail | undefined>(undefined);
	let applyOutput = $state('');
	let gradeResponse = $state<GradeScenarioResponse | undefined>(undefined);

	$effect(() => {
		fixYaml = data.scenario.faultInjectors[0]?.yaml ?? data.scenario.setupManifests[0]?.yaml ?? '';
		hintIndex = 0;
		session = undefined;
		terminalToken = undefined;
		injectedFaults = [];
		problem = undefined;
		applyOutput = '';
		gradeResponse = undefined;
	});

	async function handleStartScenario() {
		busy = 'start';
		problem = undefined;
		gradeResponse = undefined;
		applyOutput = '';
		try {
			const res = await startScenario(data.scenario.id);
			session = res.session;
			terminalToken = res.terminalToken;
			injectedFaults = res.injectedFaults;
		} catch (err) {
			if (err instanceof LabApiError) {
				problem = err.problem;
			}
		} finally {
			busy = null;
		}
	}

	async function handleApplyFix() {
		if (!session) return;
		busy = 'apply';
		problem = undefined;
		try {
			const res = await applySessionManifest(session.id, fixYaml);
			applyOutput = res.output;
		} catch (err) {
			if (err instanceof LabApiError) {
				problem = err.problem;
			}
		} finally {
			busy = null;
		}
	}

	async function handleGrade() {
		if (!session) return;
		busy = 'grade';
		problem = undefined;
		try {
			gradeResponse = await gradeScenario(data.scenario.id, session.id);
		} catch (err) {
			if (err instanceof LabApiError) {
				problem = err.problem;
			}
		} finally {
			busy = null;
		}
	}

	async function handleTeardown() {
		if (!session) return;
		busy = 'teardown';
		problem = undefined;
		try {
			await deleteLabSession(session.id);
			session = undefined;
			terminalToken = undefined;
			injectedFaults = [];
			applyOutput = '';
		} catch (err) {
			if (err instanceof LabApiError) {
				problem = err.problem;
			}
		} finally {
			busy = null;
		}
	}
</script>

<svelte:head>
	<title>{data.scenario.title} — KEA Scenarios</title>
</svelte:head>

<div class="mx-auto max-w-[1600px] space-y-6">
	<div class="flex flex-wrap items-center justify-between gap-3">
		<a
			href="/scenarios"
			class="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--accent-primary)]"
		>
			<ArrowLeft class="h-4 w-4" aria-hidden="true" />
			<span>Back to Incident Scenarios</span>
		</a>

		<div class="flex flex-wrap items-center gap-2 text-xs">
			<span class="rounded-full bg-[var(--accent-subtle)] px-2.5 py-1 font-semibold uppercase text-[var(--accent-primary)]">
				{data.scenario.category}
			</span>
			<span class="rounded-full border border-[var(--border-subtle)] px-2.5 py-1 font-semibold capitalize text-[var(--text-secondary)]">
				{data.scenario.difficulty}
			</span>
			<span class="rounded-full border border-[var(--border-subtle)] px-2.5 py-1 font-semibold text-[var(--text-secondary)]">
				{data.scenario.certDomains.join(' · ')}
			</span>
		</div>
	</div>

	<header class="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6">
		<div class="flex flex-wrap items-start justify-between gap-4">
			<div class="space-y-2 max-w-3xl">
				<h1 class="text-xl sm:text-2xl font-bold tracking-tight">{data.scenario.title}</h1>
				<ul class="list-disc pl-5 space-y-1 text-sm text-[var(--text-secondary)]">
					{#each data.scenario.symptoms as sym}
						<li>{sym}</li>
					{/each}
				</ul>
			</div>

			<div class="flex flex-wrap items-center gap-2">
				{#if !session}
					<button
						type="button"
						onclick={handleStartScenario}
						disabled={busy !== null}
						class="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-60"
					>
						<Play class="h-4 w-4" aria-hidden="true" />
						<span>{busy === 'start' ? 'Injecting Faults…' : 'Start Fault-Injected Scenario'}</span>
					</button>
				{:else}
					<button
						type="button"
						onclick={handleGrade}
						disabled={busy !== null}
						class="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 text-xs font-semibold text-[var(--accent-fg)]"
					>
						<ShieldCheck class="h-4 w-4" aria-hidden="true" />
						<span>{busy === 'grade' ? 'Grading Cluster…' : 'Run Objective Grader'}</span>
					</button>
					<button
						type="button"
						onclick={handleTeardown}
						disabled={busy !== null}
						class="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--status-danger)]/40 bg-[var(--status-danger)]/10 px-3 text-xs font-semibold text-[var(--status-danger)]"
					>
						<Trash2 class="h-4 w-4" aria-hidden="true" />
						<span>Teardown</span>
					</button>
				{/if}
			</div>
		</div>

		{#if problem}
			<div
				role="alert"
				class="mt-4 rounded-xl border border-[var(--status-warning)]/40 bg-[var(--status-warning)]/10 p-4 text-xs"
			>
				<div class="flex items-start gap-2.5">
					<AlertTriangle class="mt-0.5 h-4 w-4 shrink-0 text-[var(--status-warning)]" aria-hidden="true" />
					<div class="space-y-1 min-w-0">
						<p class="font-bold text-[var(--text-primary)]">
							{problem.title} ({problem.code ?? problem.status})
						</p>
						<p class="text-[var(--text-secondary)]">{problem.detail}</p>
						{#if problem.remediation}
							<pre class="mt-2 whitespace-pre-wrap break-words rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-[11px] text-[var(--text-primary)]">{problem.remediation}</pre>
						{/if}
					</div>
				</div>
			</div>
		{/if}

		<!-- Telemetry Clues & Progressive Hints -->
		<div class="mt-5 grid gap-4 lg:grid-cols-2">
			<div class="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4">
				<p class="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
					Observed Cluster Symptom Telemetry
				</p>
				<pre class="mt-2 whitespace-pre-wrap break-words font-mono text-xs text-[var(--text-primary)]">{data.scenario.initialTelemetry}</pre>
			</div>

			<div class="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 space-y-3">
				<div class="flex items-center justify-between gap-2">
					<p class="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
						Progressive Investigation Hints ({hintIndex}/{data.scenario.hints.length})
					</p>
					{#if hintIndex < data.scenario.hints.length}
						<button
							type="button"
							onclick={() => (hintIndex += 1)}
							class="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--accent-primary)] hover:border-[var(--accent-primary)]"
						>
							<HelpCircle class="h-3.5 w-3.5" aria-hidden="true" />
							<span>Reveal Next Hint</span>
						</button>
					{/if}
				</div>

				{#if hintIndex > 0}
					<ul class="space-y-2 text-xs text-[var(--text-primary)]">
						{#each data.scenario.hints.slice(0, hintIndex) as hint, idx}
							<li class="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5">
								<strong>Hint {idx + 1}:</strong> {hint}
							</li>
						{/each}
					</ul>
				{:else}
					<p class="text-xs text-[var(--text-secondary)]">
						Inspect telemetry first; reveal a hint only if you get stuck.
					</p>
				{/if}
			</div>
		</div>
	</header>

	<!-- Fault Remediation Editor & Terminal -->
	<div class="grid gap-5 xl:grid-cols-2">
		<section aria-label="Scenario remediation YAML workspace" class="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-3">
			<div class="flex flex-wrap items-center justify-between gap-2">
				<div>
					<h2 class="text-sm font-bold text-[var(--text-primary)]">
						Faulty Resource Manifest ({data.scenario.faultInjectors[0]?.filename ?? 'fix.yaml'})
					</h2>
					{#if injectedFaults.length > 0}
						<p class="text-xs text-[var(--status-warning)]">
							Active fault(s): {injectedFaults.join(', ')}
						</p>
					{/if}
				</div>
				<button
					type="button"
					onclick={handleApplyFix}
					disabled={!session || busy !== null}
					class="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3 text-xs font-semibold text-[var(--accent-fg)] disabled:opacity-50"
				>
					<span>{busy === 'apply' ? 'Applying Fix…' : 'Apply Fix Manifest'}</span>
				</button>
			</div>

			<YamlEditor bind:value={fixYaml} label={`Scenario fix manifest editor for ${data.scenario.id}`} />

			{#if applyOutput}
				<pre class="whitespace-pre-wrap break-words rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 font-mono text-xs text-[var(--text-primary)]">{applyOutput}</pre>
			{/if}
		</section>

		<LabTerminal
			sessionId={session?.id}
			{terminalToken}
			offlineReason={problem?.detail ?? 'Start the fault-injected scenario above to connect xterm.js PTY directly to your ephemeral cluster.'}
			remediation={problem?.remediation}
		/>
	</div>

	<!-- Objective Grader Matrix & Root-Cause Post-Mortem -->
	<section aria-label="Objective Kubernetes API assertions" class="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
		<div class="flex flex-wrap items-center justify-between gap-2">
			<h2 class="text-base font-bold text-[var(--text-primary)]">Objective Cluster Assertions</h2>
			{#if gradeResponse}
				<span
					class="rounded-full px-3 py-1 text-xs font-bold {gradeResponse.attempt.passed
						? 'bg-[var(--status-success)]/15 text-[var(--status-success)]'
						: 'bg-[var(--status-danger)]/15 text-[var(--status-danger)]'}"
				>
					{gradeResponse.attempt.passed ? `PASSED (${gradeResponse.attempt.score}%)` : `NOT YET (${gradeResponse.attempt.score}%)`}
				</span>
			{/if}
		</div>

		<div class="space-y-2">
			{#if gradeResponse}
				{#each gradeResponse.attempt.evaluations as ev}
					<div class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3 text-xs">
						<div class="flex items-center gap-2">
							{#if ev.passed}
								<CheckCircle2 class="h-4 w-4 shrink-0 text-[var(--status-success)]" aria-hidden="true" />
							{:else}
								<XCircle class="h-4 w-4 shrink-0 text-[var(--status-danger)]" aria-hidden="true" />
							{/if}
							<span class="font-semibold text-[var(--text-primary)]">{ev.title}</span>
						</div>
						<div class="font-mono text-[11px] text-[var(--text-secondary)]">
							Expected: <strong>{ev.expected}</strong> · Observed: <strong>{ev.observed}</strong>
						</div>
					</div>
				{/each}
			{:else}
				{#each data.scenario.assertions as a}
					<div class="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3 text-xs">
						<span class="font-semibold text-[var(--text-primary)]">{a.title}</span>
						<span class="font-mono text-[11px] text-[var(--text-secondary)]">
							{a.type} ({a.namespace}/{a.resourceName})
						</span>
					</div>
				{/each}
			{/if}
		</div>

		{#if gradeResponse?.postMortem}
			<div class="rounded-xl border border-[var(--status-success)]/40 bg-[var(--status-success)]/10 p-4 text-xs">
				<p class="font-bold text-[var(--status-success)]">Post-Resolution Engineering Root Cause</p>
				<p class="mt-1 leading-relaxed text-[var(--text-primary)]">{gradeResponse.postMortem}</p>
			</div>
		{/if}

		<div class="flex flex-wrap items-center gap-3 pt-1 text-xs">
			{#each data.scenario.officialRefs as ref}
				<a
					href={ref.url}
					target="_blank"
					rel="noopener noreferrer"
					class="inline-flex items-center gap-1 font-medium text-[var(--accent-primary)] hover:underline"
				>
					<span>Official Reference: {ref.label}</span>
					<ExternalLink class="h-3.5 w-3.5" aria-hidden="true" />
				</a>
			{/each}
		</div>
	</section>
</div>
