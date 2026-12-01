<script lang="ts">
	import { CheckCircle2, HelpCircle, XCircle } from 'lucide-svelte';
	import type { KnowledgeCheckQuestion } from '#lib/types/learning.ts';

	let { checks }: { checks: KnowledgeCheckQuestion[] } = $props();

	let selectedAnswers = $state<Record<string, number>>({});

	function selectOption(questionId: string, idx: number) {
		selectedAnswers = { ...selectedAnswers, [questionId]: idx };
	}
</script>

{#if checks.length > 0}
	<section
		aria-labelledby="knowledge-check-heading"
		class="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-5"
	>
		<div class="flex items-center gap-2">
			<HelpCircle class="h-5 w-5 text-[var(--accent-primary)]" aria-hidden="true" />
			<h2 id="knowledge-check-heading" class="text-lg font-semibold">Check Your Understanding</h2>
		</div>

		<div class="space-y-5">
			{#each checks as q, qi}
				{@const chosen = selectedAnswers[q.id]}
				{@const answered = chosen !== undefined}
				{@const isCorrect = answered && chosen === q.correctIndex}
				<fieldset class="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 space-y-3">
					<legend class="px-1 text-sm font-semibold text-[var(--text-primary)]">
						Q{qi + 1}. {q.prompt}
					</legend>

					<div class="space-y-2">
						{#each q.options as opt, oi}
							{@const selected = chosen === oi}
							<button
								type="button"
								onclick={() => selectOption(q.id, oi)}
								aria-pressed={selected}
								class="flex w-full min-h-[44px] items-center justify-between gap-3 rounded-lg border px-3.5 py-2 text-left text-xs sm:text-sm transition-colors {selected
									? oi === q.correctIndex
										? 'border-[var(--status-success)] bg-[var(--bg-surface)] font-semibold text-[var(--text-primary)]'
										: 'border-[var(--status-error)] bg-[var(--bg-surface)] font-semibold text-[var(--text-primary)]'
									: 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--accent-primary)] hover:text-[var(--text-primary)]'}"
							>
								<span>{opt}</span>
								{#if selected}
									{#if oi === q.correctIndex}
										<CheckCircle2 class="h-4 w-4 shrink-0 text-[var(--status-success)]" aria-hidden="true" />
									{:else}
										<XCircle class="h-4 w-4 shrink-0 text-[var(--status-error)]" aria-hidden="true" />
									{/if}
								{/if}
							</button>
						{/each}
					</div>

					{#if answered}
						<div
							aria-live="polite"
							class="rounded-lg border px-3.5 py-2.5 text-xs sm:text-sm {isCorrect
								? 'border-[var(--status-success)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
								: 'border-[var(--status-error)] bg-[var(--bg-surface)] text-[var(--text-primary)]'}"
						>
							<span class="font-semibold {isCorrect ? 'text-[var(--status-success)]' : 'text-[var(--status-error)]'}">
								{isCorrect ? 'Correct:' : 'Not quite:'}
							</span>
							<span> {q.explanation}</span>
						</div>
					{/if}
				</fieldset>
			{/each}
		</div>
	</section>
{/if}
