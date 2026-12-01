<script lang="ts">
	import { ArrowLeft, CheckCircle2, Clock, ExternalLink, Terminal } from 'lucide-svelte';
	import { TRACK_MAP } from '#lib/data/curriculum.ts';
	import { learningState } from '#lib/stores/learning.svelte.ts';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
</script>

<svelte:head>
	<title>{data.track.code}: {data.track.title} — KEA</title>
</svelte:head>

<div class="mx-auto max-w-5xl space-y-6">
	<a
		href="/tracks"
		class="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--accent-primary)]"
	>
		<ArrowLeft class="h-4 w-4" aria-hidden="true" />
		<span>All Tracks</span>
	</a>

	<header class="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
		<div class="flex flex-wrap items-center gap-2">
			<span class="rounded-md bg-[var(--accent-subtle)] px-2.5 py-1 font-mono text-xs font-semibold text-[var(--accent-primary)]">
				{data.track.code} · {data.track.level}
			</span>
			{#each data.track.certDomains as cert}
				<span class="rounded bg-[var(--bg-elevated)] px-2 py-0.5 text-xs font-medium text-[var(--text-secondary)]">
					{cert}
				</span>
			{/each}
		</div>

		<h1 class="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">{data.track.title}</h1>
		<p class="mt-2 max-w-[68ch] text-sm sm:text-base text-[var(--text-secondary)]">{data.track.summary}</p>

		{#if data.track.prerequisites.length > 0}
			<div class="mt-4 flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
				<span class="font-semibold">Recommended Prerequisites:</span>
				{#each data.track.prerequisites as pid}
					{@const ptrack = TRACK_MAP.get(pid)}
					{#if ptrack}
						<a
							href={`/tracks/${ptrack.id}`}
							class="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 hover:border-[var(--accent-primary)]"
						>
							{ptrack.code}: {ptrack.title}
						</a>
					{/if}
				{/each}
			</div>
		{/if}
	</header>

	<section aria-labelledby="lessons-list-heading" class="space-y-3">
		<h2 id="lessons-list-heading" class="text-lg font-semibold">Lessons in {data.track.code}</h2>
		{#each data.lessons as lesson, idx}
			{@const done = learningState.isCompleted(lesson.id)}
			<article class="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
				<div class="flex flex-wrap items-start justify-between gap-4">
					<div class="max-w-[68ch]">
						<div class="flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
							<span class="font-mono font-semibold text-[var(--accent-primary)]">Lesson {idx + 1}</span>
							<span class="inline-flex items-center gap-1">
								<Clock class="h-3.5 w-3.5" aria-hidden="true" />
								{lesson.estimatedMinutes} min
							</span>
							<span>K8s {lesson.kubernetesVersion}</span>
							{#if lesson.hasRealLab}
								<span class="inline-flex items-center gap-1 rounded bg-[var(--bg-elevated)] px-2 py-0.5 text-[11px] font-medium">
									<Terminal class="h-3 w-3" aria-hidden="true" />
									Real Lab Spec Ready (Stage 5)
								</span>
							{/if}
						</div>

						<h3 class="mt-2 text-lg font-semibold">
							<a href={`/lessons/${lesson.id}`} class="hover:text-[var(--accent-primary)]">
								{lesson.title}
							</a>
						</h3>
						<p class="mt-1 text-sm text-[var(--text-secondary)]">{lesson.subtitle}</p>
					</div>

					<div class="flex items-center gap-2">
						{#if done}
							<span class="inline-flex items-center gap-1 rounded-lg bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-semibold text-[var(--status-success)]">
								<CheckCircle2 class="h-4 w-4" aria-hidden="true" />
								Completed
							</span>
						{/if}
						<a
							href={`/lessons/${lesson.id}`}
							class="inline-flex min-h-[44px] items-center rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-sm font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-primary-hover)]"
						>
							Open Lesson →
						</a>
					</div>
				</div>

				{#if lesson.officialRefs.length > 0}
					<div class="mt-4 flex flex-wrap gap-3 border-t border-[var(--border-subtle)] pt-3 text-xs">
						{#each lesson.officialRefs as ref}
							<a
								href={ref.url}
								target="_blank"
								rel="noopener noreferrer"
								class="inline-flex items-center gap-1 text-[var(--text-secondary)] hover:text-[var(--accent-primary)]"
							>
								<span>{ref.label}</span>
								<ExternalLink class="h-3 w-3" aria-hidden="true" />
							</a>
						{/each}
					</div>
				{/if}
			</article>
		{/each}
	</section>
</div>
