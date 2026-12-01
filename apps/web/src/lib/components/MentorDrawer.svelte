<script lang="ts">
	import { page } from '$app/state';
	import { Bot, ShieldAlert, ShieldCheck, Sparkles, X } from 'lucide-svelte';
	import { askMentor, type MentorAnswer, type MentorProviderId } from '#lib/ai/mentor.ts';
	import { learningState } from '#lib/stores/learning.svelte.ts';

	let {
		open = $bindable(false)
	}: {
		open: boolean;
	} = $props();

	let question = $state('');
	let provider = $state<MentorProviderId>('deterministic_rules');
	let externalAiAllowed = $state(false);
	let busy = $state(false);
	let errorText = $state('');
	let answer = $state<MentorAnswer | undefined>(undefined);

	let activeLessonId = $derived(
		page.url.pathname.startsWith('/lessons/') ? page.url.pathname.replace('/lessons/', '').split('/')[0] : undefined
	);
	let activeScenarioId = $derived(
		page.url.pathname.startsWith('/scenarios/')
			? page.url.pathname.replace('/scenarios/', '').split('/')[0]
			: undefined
	);

	async function submitPrompt(e: SubmitEvent) {
		e.preventDefault();
		if (!question.trim()) return;
		busy = true;
		errorText = '';
		try {
			answer = await askMentor({
				question,
				provider,
				externalAiAllowed,
				lessonId: activeLessonId,
				scenarioId: activeScenarioId,
				completedLessonIds: learningState.completedIds
			});
		} catch (err) {
			errorText = err instanceof Error ? err.message : 'Unable to query mentor provider.';
		} finally {
			busy = false;
		}
	}
</script>

{#if open}
	<div
		class="fixed inset-0 z-50 flex justify-end"
		role="dialog"
		aria-modal="true"
		aria-label="Context-aware Kubernetes AI Mentor"
	>
		<button
			type="button"
			aria-label="Close AI mentor drawer"
			onclick={() => (open = false)}
			class="fixed inset-0 bg-black/50"
		></button>

		<div class="relative z-10 flex h-full w-full max-w-md flex-col border-l border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-2xl overflow-y-auto">
			<div class="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
				<div class="flex items-center gap-2">
					<Bot class="h-5 w-5 text-[var(--accent-primary)]" aria-hidden="true" />
					<h2 class="text-sm font-bold text-[var(--text-primary)]">KEA AI Learning Mentor</h2>
				</div>
				<button
					type="button"
					onclick={() => (open = false)}
					aria-label="Close mentor"
					class="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg hover:bg-[var(--bg-elevated)]"
				>
					<X class="h-4 w-4" aria-hidden="true" />
				</button>
			</div>

			<div class="mt-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-xs space-y-2">
				<div class="flex items-center gap-1.5 font-semibold text-[var(--status-success)]">
					<ShieldCheck class="h-3.5 w-3.5" aria-hidden="true" />
					<span>Pre-LLM Secret Redaction Active</span>
				</div>
				<p class="text-[var(--text-secondary)]">
					Context: <code>{activeLessonId ?? activeScenarioId ?? 'Curriculum Overview'}</code>
				</p>
			</div>

			<form onsubmit={submitPrompt} class="mt-4 space-y-3">
				<div>
					<label for="drawer-provider" class="block text-xs font-semibold text-[var(--text-secondary)]">
						Mentor Engine
					</label>
					<select
						id="drawer-provider"
						bind:value={provider}
						class="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-2 text-xs font-semibold text-[var(--text-primary)]"
					>
						<option value="deterministic_rules">Offline Knowledge-Graph Mentor (Zero GPU/API)</option>
						<option value="ollama">Local Ollama</option>
						<option value="openai_compat">External OpenAI-Compatible</option>
					</select>
				</div>

				<label class="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
					<input type="checkbox" bind:checked={externalAiAllowed} />
					<span>Allow outbound external LLM calls (when external provider chosen)</span>
				</label>

				<div>
					<label for="drawer-question" class="block text-xs font-semibold text-[var(--text-secondary)]">
						Ask a conceptual or troubleshooting question
					</label>
					<textarea
						id="drawer-question"
						rows="4"
						bind:value={question}
						placeholder="e.g. Why did my Pod hit OOMKilled exit 137?"
						class="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-xs text-[var(--text-primary)]"
					></textarea>
				</div>

				<button
					type="submit"
					disabled={busy || !question.trim()}
					class="inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 text-xs font-semibold text-[var(--accent-fg)] disabled:opacity-50"
				>
					<Sparkles class="h-3.5 w-3.5" aria-hidden="true" />
					<span>{busy ? 'Analyzing Safely…' : 'Ask Mentor'}</span>
				</button>
			</form>

			{#if errorText}
				<div role="alert" class="mt-4 rounded-xl border border-[var(--status-error)]/40 bg-[var(--status-error)]/10 p-3 text-xs text-[var(--status-error)]">
					<div class="flex items-center gap-1.5 font-bold">
						<ShieldAlert class="h-4 w-4 shrink-0" aria-hidden="true" />
						<span>Provider Unavailable</span>
					</div>
					<p class="mt-1">{errorText}</p>
				</div>
			{/if}

			{#if answer}
				<div class="mt-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 text-xs space-y-2">
					<div class="flex items-center justify-between text-[11px] font-semibold text-[var(--text-secondary)]">
						<span>{answer.provider} ({answer.model})</span>
						<span>Redacted: {answer.redactedCount} secret(s)</span>
					</div>
					<p class="whitespace-pre-wrap leading-relaxed text-[var(--text-primary)]">{answer.reply}</p>
				</div>
			{/if}

			<div class="mt-auto pt-4 border-t border-[var(--border-subtle)]">
				<a
					href="/mentor"
					onclick={() => (open = false)}
					class="block text-center text-xs font-semibold text-[var(--accent-primary)] hover:underline"
				>
					Open Full Adaptive Learning Path &amp; Gap Analysis →
				</a>
			</div>
		</div>
	</div>
{/if}
