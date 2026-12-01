<script lang="ts">
	import { ArrowLeft, CheckCircle2 } from 'lucide-svelte';
	import { learningState } from '#lib/stores/learning.svelte.ts';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	let completed = $derived(learningState.isCompleted(data.lesson.id));
</script>

<svelte:head>
	<title>{data.lesson.title} — KEA</title>
</svelte:head>

<div class="mx-auto max-w-5xl space-y-6">
	{#if data.track}
		<a
			href={`/tracks/${data.track.id}`}
			class="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--accent-primary)]"
		>
			<ArrowLeft class="h-4 w-4" aria-hidden="true" />
			<span>{data.track.code}: {data.track.title}</span>
		</a>
	{/if}

	<header class="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
		<div class="flex flex-wrap items-center justify-between gap-3">
			<div>
				<span class="font-mono text-xs font-semibold text-[var(--accent-primary)]">
					{data.lesson.kubernetesVersion} · {data.lesson.estimatedMinutes} min
				</span>
				<h1 class="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">{data.lesson.title}</h1>
				<p class="mt-2 max-w-[68ch] text-sm text-[var(--text-secondary)]">{data.lesson.subtitle}</p>
			</div>

			<button
				type="button"
				onclick={() => learningState.toggleCompleted(data.lesson.id)}
				aria-pressed={completed}
				class="inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold {completed
					? 'bg-[var(--status-success)] text-[#090D16]'
					: 'border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:border-[var(--accent-primary)]'}"
			>
				<CheckCircle2 class="h-4 w-4" aria-hidden="true" />
				<span>{completed ? 'Completed' : 'Mark Completed'}</span>
			</button>
		</div>
	</header>

	<section class="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
		{#each data.lesson.narrativeBlocks as block}
			<div class="max-w-[68ch]">
				<h2 class="text-lg font-semibold">{block.heading}</h2>
				<p class="mt-1.5 text-sm sm:text-base text-[var(--text-secondary)]">{block.body}</p>
			</div>
		{/each}

		<div class="mt-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
			<p class="font-mono text-xs font-semibold text-[var(--text-secondary)]">{data.lesson.yamlSnippet.filename}</p>
			<pre class="mt-2 overflow-x-auto text-xs sm:text-sm text-[var(--text-primary)]"><code>{data.lesson.yamlSnippet.code}</code></pre>
		</div>
	</section>
</div>
