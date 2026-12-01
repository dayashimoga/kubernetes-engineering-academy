<script lang="ts">
	import { ArrowRight, Bot, ShieldAlert, ShieldCheck, Sparkles, Target } from 'lucide-svelte';
	import { askMentor, computeAdaptivePlan, type MentorAnswer, type MentorProviderId } from '#lib/ai/mentor.ts';
	import { learningState } from '#lib/stores/learning.svelte.ts';

	let provider = $state<MentorProviderId>('deterministic_rules');
	let externalAiAllowed = $state(false);
	let question = $state('');
	let diagnostics = $state('');
	let busy = $state(false);
	let errorText = $state('');
	let answer = $state<MentorAnswer | undefined>(undefined);

	let plan = $derived(computeAdaptivePlan(learningState.completedIds));

	async function handleAsk(e: SubmitEvent) {
		e.preventDefault();
		if (!question.trim()) return;
		busy = true;
		errorText = '';
		try {
			answer = await askMentor({
				question,
				diagnostics,
				provider,
				externalAiAllowed,
				lessonId: plan.nextLessons[0]?.id,
				completedLessonIds: learningState.completedIds
			});
		} catch (err) {
			errorText = err instanceof Error ? err.message : 'AI Mentor request failed.';
		} finally {
			busy = false;
		}
	}
</script>

<svelte:head>
	<title>AI Mentor &amp; Adaptive Path — KEA</title>
</svelte:head>

<div class="mx-auto max-w-[1600px] space-y-6">
	<header class="flex flex-wrap items-end justify-between gap-4">
		<div>
			<div class="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1 text-xs font-semibold text-[var(--accent-primary)]">
				<Bot class="h-3.5 w-3.5" aria-hidden="true" />
				<span>Provider-Independent AI Mentor &amp; Privacy Guardrails</span>
			</div>
			<h1 class="mt-2 text-2xl sm:text-3xl font-bold tracking-tight">Adaptive Learning Path &amp; Gap Detection</h1>
			<p class="mt-1 max-w-3xl text-sm text-[var(--text-secondary)]">
				Prerequisite-aware recommendations across T0–T10, certification gap detection, and secret-scrubbed
				diagnostic guidance with zero mandatory external API keys or GPUs.
			</p>
		</div>
	</header>

	<div class="grid gap-6 xl:grid-cols-12">
		<!-- Left: Adaptive Path & Cert Gap Breakdown (7 cols) -->
		<div class="xl:col-span-7 space-y-6">
			<section aria-label="Recommended next lessons" class="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
				<div class="flex items-center justify-between gap-2">
					<h2 class="text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
						<Target class="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
						<span>Adaptive Next Steps (Prerequisites Unblocked)</span>
					</h2>
					<span class="text-xs font-semibold text-[var(--accent-primary)]">
						{plan.completedCount}/{plan.totalLessons} ({plan.overallPercent}%)
					</span>
				</div>

				<div class="grid gap-3 sm:grid-cols-2">
					{#each plan.nextLessons as lesson}
						<a
							href={`/lessons/${lesson.id}`}
							class="group flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 hover:border-[var(--accent-primary)]"
						>
							<div>
								<p class="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
									{lesson.certDomains.join(' · ')} · {lesson.estimatedMinutes}m
								</p>
								<h3 class="mt-1 text-sm font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)]">
									{lesson.title}
								</h3>
								<p class="mt-1 text-xs text-[var(--text-secondary)]">{lesson.subtitle}</p>
							</div>
							<span class="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-primary)]">
								<span>Start Lesson</span>
								<ArrowRight class="h-3.5 w-3.5" aria-hidden="true" />
							</span>
						</a>
					{/each}
				</div>
			</section>

			<section aria-label="Certification gap detection" class="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-3">
				<h2 class="text-base font-bold text-[var(--text-primary)]">Certification Coverage &amp; Knowledge Gaps</h2>
				<div class="space-y-3">
					{#each plan.certGaps as gap}
						<div class="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
							<div class="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
								<span>{gap.cert} Readiness Coverage</span>
								<span class="text-[var(--accent-primary)]">{gap.completed}/{gap.total} ({gap.percent}%)</span>
							</div>
							<div class="mt-2 h-1.5 w-full rounded-full bg-[var(--bg-canvas)] overflow-hidden">
								<div class="h-full bg-[var(--accent-primary)]" style={`width: ${gap.percent}%`}></div>
							</div>
							{#if gap.recommendedLesson}
								<a
									href={`/lessons/${gap.recommendedLesson.id}`}
									class="mt-2 inline-block text-xs font-semibold text-[var(--accent-primary)] hover:underline"
								>
									Close gap → {gap.recommendedLesson.title}
								</a>
							{/if}
						</div>
					{/each}
				</div>
			</section>
		</div>

		<!-- Right: Privacy-Guarded Mentor Console (5 cols) -->
		<section aria-label="AI Mentor prompt console" class="xl:col-span-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
			<div class="flex items-center justify-between gap-2">
				<h2 class="text-base font-bold text-[var(--text-primary)]">Ask the Kubernetes Mentor</h2>
				<span class="inline-flex items-center gap-1 rounded-full border border-[var(--status-success)]/40 bg-[var(--bg-elevated)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--status-success)]">
					<ShieldCheck class="h-3.5 w-3.5" aria-hidden="true" />
					Secret Scrubbing ON
				</span>
			</div>

			<form onsubmit={handleAsk} class="space-y-3">
				<div>
					<label for="mentor-provider-select" class="block text-xs font-semibold text-[var(--text-secondary)]">
						Provider Adapter
					</label>
					<select
						id="mentor-provider-select"
						bind:value={provider}
						class="mt-1 w-full min-h-[40px] rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-xs font-semibold text-[var(--text-primary)]"
					>
						<option value="deterministic_rules">Deterministic Knowledge Graph (Offline, Zero Key)</option>
						<option value="ollama">Local Ollama</option>
						<option value="openai_compat">OpenAI-Compatible Gateway</option>
						<option value="gemini">Google Gemini Adapter</option>
						<option value="anthropic">Anthropic Claude Adapter</option>
					</select>
				</div>

				<label class="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
					<input type="checkbox" bind:checked={externalAiAllowed} />
					<span>Opt in to outbound external AI dispatch (never defaults on)</span>
				</label>

				<div>
					<label for="mentor-question-input" class="block text-xs font-semibold text-[var(--text-secondary)]">
						Engineering Question
					</label>
					<textarea
						id="mentor-question-input"
						rows="3"
						bind:value={question}
						placeholder="Ask about Pods, CoreDNS, NetworkPolicy, RBAC, etcd, or attach sanitized diagnostics..."
						class="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-xs text-[var(--text-primary)]"
					></textarea>
				</div>

				<div>
					<label for="mentor-diag-input" class="block text-xs font-semibold text-[var(--text-secondary)]">
						Optional Cluster Diagnostics / YAML (secrets auto-redacted pre-send)
					</label>
					<textarea
						id="mentor-diag-input"
						rows="3"
						bind:value={diagnostics}
						placeholder="Paste kubectl describe / events / logs (Bearer tokens & kubeconfig keys are stripped automatically)"
						class="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 font-mono text-xs text-[var(--text-primary)]"
					></textarea>
				</div>

				<button
					type="submit"
					disabled={busy || !question.trim()}
					class="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 text-xs font-semibold text-[var(--accent-fg)] disabled:opacity-50"
				>
					<Sparkles class="h-4 w-4" aria-hidden="true" />
					<span>{busy ? 'Generating Grounded Guidance…' : 'Get Grounded Answer'}</span>
				</button>
			</form>

			{#if errorText}
				<div role="alert" class="rounded-xl border border-[var(--status-error)]/40 bg-[var(--status-error)]/10 p-3 text-xs text-[var(--status-error)]">
					<div class="flex items-center gap-1.5 font-bold">
						<ShieldAlert class="h-4 w-4 shrink-0" aria-hidden="true" />
						<span>Provider Blocked / Offline</span>
					</div>
					<p class="mt-1">{errorText}</p>
				</div>
			{/if}

			{#if answer}
				<div class="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 text-xs space-y-2">
					<div class="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold text-[var(--text-secondary)]">
						<span>Engine: {answer.provider} ({answer.model})</span>
						<span class="text-[var(--status-success)]" data-testid="mentor-redacted-badge">
							Redacted secrets: {answer.redactedCount}
						</span>
					</div>
					<p class="font-mono text-[11px] text-[var(--text-secondary)]">
						Sanitized prompt: {answer.sanitizedPrompt}
					</p>
					<p class="whitespace-pre-wrap leading-relaxed text-[var(--text-primary)]">{answer.reply}</p>
				</div>
			{/if}
		</section>
	</div>
</div>
