<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import type { CertCode } from '@kea/contracts';
	import {
		Award,
		CheckCircle2,
		Clock,
		Flame,
		Play,
		ShieldCheck,
		XCircle
	} from 'lucide-svelte';
	import { SCENARIOS_BY_ID } from '#lib/data/scenarios.ts';
	import {
		CERT_BLUEPRINTS,
		computeCertReadiness,
		getQuestionsForCert,
		loadLocalExamAttempts,
		startAndGradeWithBackendFallback,
		type CertBlueprint,
		type ExamQuestion,
		type GradedExamAttempt
	} from '#lib/exams/engine.ts';
	import { learningState } from '#lib/stores/learning.svelte.ts';

	let activeBlueprint = $state<CertBlueprint | undefined>(undefined);
	let examQuestions = $state<ExamQuestion[]>([]);
	let answers = $state<Record<string, number>>({});
	let startedAt = $state<string>('');
	let remainingSeconds = $state<number>(0);
	let submitting = $state(false);
	let latestResult = $state<GradedExamAttempt | undefined>(undefined);
	let attemptHistory = $state<GradedExamAttempt[]>([]);

	let timerId: number | undefined;

	function stopTimer() {
		if (timerId !== undefined) {
			window.clearInterval(timerId);
			timerId = undefined;
		}
	}

	function startTimedExam(bp: CertBlueprint) {
		stopTimer();
		activeBlueprint = bp;
		examQuestions = getQuestionsForCert(bp.code);
		answers = {};
		startedAt = new Date().toISOString();
		remainingSeconds = bp.durationMinutes * 60;
		latestResult = undefined;

		timerId = window.setInterval(() => {
			if (remainingSeconds > 0) {
				remainingSeconds -= 1;
			} else {
				stopTimer();
			}
		}, 1000);
	}

	async function submitExam() {
		if (!activeBlueprint) return;
		submitting = true;
		stopTimer();
		try {
			latestResult = await startAndGradeWithBackendFallback(
				activeBlueprint.code,
				examQuestions,
				answers,
				startedAt
			);
			attemptHistory = loadLocalExamAttempts();
		} finally {
			submitting = false;
		}
	}

	function formatCountdown(secs: number): string {
		const m = Math.floor(secs / 60);
		const s = secs % 60;
		return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
	}

	function selectOption(qId: string, idx: number) {
		answers = { ...answers, [qId]: idx };
	}

	onMount(() => {
		attemptHistory = loadLocalExamAttempts();
	});

	onDestroy(stopTimer);
</script>

<svelte:head>
	<title>CNCF Certification Readiness &amp; Exams — KEA</title>
</svelte:head>

<div class="mx-auto max-w-[1600px] space-y-6">
	<header class="flex flex-wrap items-end justify-between gap-4">
		<div>
			<div class="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1 text-xs font-semibold text-[var(--accent-primary)]">
				<Award class="h-3.5 w-3.5" aria-hidden="true" />
				<span>CNCF Certification Readiness &amp; Timed Practice Assessments</span>
			</div>
			<h1 class="mt-2 text-2xl sm:text-3xl font-bold tracking-tight">Certification Prep (KCNA, KCSA, CKAD, CKA, CKS)</h1>
			<p class="mt-1 max-w-3xl text-sm text-[var(--text-secondary)]">
				Track your readiness against official CNCF exam domain weights, launch timed practical assessments, and
				pair conceptual checks with real cluster troubleshooting drills.
			</p>
		</div>
	</header>

	<!-- Certification Cards Grid -->
	<div class="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
		{#each CERT_BLUEPRINTS as bp}
			{@const readiness = computeCertReadiness(bp.code, learningState.completedIds)}
			{@const qsCount = getQuestionsForCert(bp.code).length}
			<article class="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
				<div class="space-y-3">
					<div class="flex items-center justify-between gap-2">
						<span class="rounded-lg bg-[var(--accent-subtle)] px-2.5 py-1 text-xs font-bold text-[var(--accent-primary)]">
							{bp.code}
						</span>
						<span class="text-xs font-semibold text-[var(--text-secondary)]">
							Pass &ge; {bp.passingPercent}% · {bp.durationMinutes}m
						</span>
					</div>

					<div>
						<h2 class="text-base font-bold text-[var(--text-primary)]">{bp.name}</h2>
						<p class="mt-0.5 text-xs text-[var(--text-secondary)]">{bp.format}</p>
					</div>

					<div>
						<div class="flex items-center justify-between text-xs font-semibold">
							<span class="text-[var(--text-secondary)]">Curriculum Readiness</span>
							<span class="text-[var(--accent-primary)]">{readiness}%</span>
						</div>
						<div class="mt-1.5 h-1.5 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden">
							<div class="h-full bg-[var(--accent-primary)]" style={`width: ${readiness}%`}></div>
						</div>
					</div>

					<ul class="space-y-1 text-[11px] text-[var(--text-secondary)]">
						{#each bp.domains as d}
							<li class="flex justify-between gap-2">
								<span class="truncate">{d.name}</span>
								<span class="font-mono font-semibold text-[var(--text-primary)]">{d.weight}%</span>
							</li>
						{/each}
					</ul>

					<div class="flex flex-wrap gap-1.5 pt-1">
						{#each bp.practicalScenarios as sid}
							{@const scn = SCENARIOS_BY_ID[sid]}
							{#if scn}
								<a
									href={`/scenarios/${sid}`}
									class="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 text-[11px] font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
								>
									<Flame class="h-3 w-3 text-[var(--accent-primary)]" aria-hidden="true" />
									<span>{sid}</span>
								</a>
							{/if}
						{/each}
					</div>
				</div>

				<button
					type="button"
					onclick={() => startTimedExam(bp)}
					class="inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-primary-hover)]"
				>
					<Play class="h-3.5 w-3.5" aria-hidden="true" />
					<span>Start {bp.code} Timed Exam ({qsCount} Checks)</span>
				</button>
			</article>
		{/each}
	</div>

	<!-- Active Timed Exam Workspace -->
	{#if activeBlueprint}
		<section
			aria-label={`${activeBlueprint.code} timed certification assessment`}
			class="rounded-2xl border border-[var(--accent-primary)]/40 bg-[var(--bg-surface)] p-6 space-y-5"
		>
			<div class="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
				<div>
					<h2 class="text-lg font-bold text-[var(--text-primary)]">
						{activeBlueprint.code} Timed Practice Assessment
					</h2>
					<p class="text-xs text-[var(--text-secondary)]">
						Passing Score: {activeBlueprint.passingPercent}% · Tracks: {activeBlueprint.mappedTracks.join(', ')}
					</p>
				</div>

				<div class="flex items-center gap-3">
					<span
						class="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 font-mono text-sm font-bold text-[var(--accent-primary)]"
					>
						<Clock class="h-4 w-4" aria-hidden="true" />
						<span>{formatCountdown(remainingSeconds)}</span>
					</span>

					{#if !latestResult}
						<button
							type="button"
							onclick={submitExam}
							disabled={submitting}
							class="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-4 text-xs font-semibold text-[var(--accent-fg)]"
						>
							<ShieldCheck class="h-4 w-4" aria-hidden="true" />
							<span>{submitting ? 'Grading…' : 'Submit Timed Exam'}</span>
						</button>
					{/if}
				</div>
			</div>

			{#if latestResult}
				<div
					role="status"
					class="rounded-xl border p-4 {latestResult.passed
						? 'border-[var(--status-success)]/40 bg-[var(--bg-elevated)]'
						: 'border-[var(--status-error)]/40 bg-[var(--bg-elevated)]'}"
				>
					<p class="text-base font-bold {latestResult.passed ? 'text-[var(--status-success)]' : 'text-[var(--status-error)]'}">
						{latestResult.passed ? 'PASSED' : 'NEEDS PRACTICE'} — {latestResult.score}% (Threshold {latestResult.passingPercent}%)
					</p>
					<ul class="mt-3 space-y-2 text-xs">
						{#each latestResult.results as r}
							<li class="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
								<div class="flex items-center gap-2 font-bold">
									{#if r.correct}
										<CheckCircle2 class="h-4 w-4 shrink-0 text-[var(--status-success)]" aria-hidden="true" />
										<span class="text-[var(--status-success)]">{r.prompt}</span>
									{:else}
										<XCircle class="h-4 w-4 shrink-0 text-[var(--status-error)]" aria-hidden="true" />
										<span class="text-[var(--status-error)]">{r.prompt}</span>
									{/if}
								</div>
								<p class="mt-1 text-[var(--text-secondary)]">{r.explanation}</p>
							</li>
						{/each}
					</ul>
				</div>
			{:else}
				<div class="space-y-4">
					{#each examQuestions as q, qi}
						<fieldset class="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4">
							<legend class="px-1 text-xs font-bold text-[var(--text-primary)]">
								{qi + 1}. {q.prompt}
							</legend>
							<div class="mt-2 grid gap-2 sm:grid-cols-2">
								{#each q.options as opt, oi}
									{@const chosen = answers[q.id] === oi}
									<button
										type="button"
										onclick={() => selectOption(q.id, oi)}
										aria-pressed={chosen}
										class="min-h-[40px] rounded-lg border px-3 py-2 text-left text-xs font-medium transition-colors {chosen
											? 'border-[var(--accent-primary)] bg-[var(--accent-subtle)] text-[var(--text-primary)]'
											: 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--accent-primary)]'}"
									>
										{opt}
									</button>
								{/each}
							</div>
						</fieldset>
					{/each}
				</div>
			{/if}
		</section>
	{/if}

	<!-- Recorded Timed Exam Attempts -->
	{#if attemptHistory.length > 0}
		<section aria-label="Certification exam attempt history" class="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-3">
			<h2 class="text-base font-bold text-[var(--text-primary)]">Recorded Practice Assessment History</h2>
			<div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
				{#each attemptHistory.slice(0, 6) as att}
					<div class="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 text-xs">
						<div class="flex items-center justify-between font-bold">
							<span>{att.certCode}</span>
							<span class={att.passed ? 'text-[var(--status-success)]' : 'text-[var(--status-error)]'}>
								{att.passed ? 'PASSED' : 'FAILED'} · {att.score}%
							</span>
						</div>
						<p class="mt-1 text-[var(--text-secondary)]">Threshold: {att.passingPercent}% · Mode: {att.source}</p>
					</div>
				{/each}
			</div>
		</section>
	{/if}
</div>
