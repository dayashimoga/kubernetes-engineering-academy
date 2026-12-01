<script lang="ts">
	import { ArrowRight, CheckCircle2, Compass, Cpu, ShieldCheck, Sparkles } from 'lucide-svelte';
	import { LESSONS, TRACKS } from '#lib/data/curriculum.ts';
	import { learningState } from '#lib/stores/learning.svelte.ts';

	let nextLesson = $derived(LESSONS[learningState.nextLessonId]);
	let completedCount = $derived(learningState.completedIds.length);
</script>

<svelte:head>
	<title>Dashboard — Kubernetes Engineering Academy</title>
</svelte:head>

<div class="mx-auto max-w-[1440px] space-y-8">
	<!-- Learning-First Hero -->
	<section
		aria-labelledby="hero-heading"
		class="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8"
	>
		<div class="grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] xl:items-center">
			<div class="max-w-[68ch]">
				<div class="flex flex-wrap items-center gap-2">
					<span
						class="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-subtle)] px-3 py-1 text-xs font-semibold text-[var(--accent-primary)]"
					>
						<Sparkles class="h-3.5 w-3.5" aria-hidden="true" />
						Mode: {learningState.mode.toUpperCase()}
					</span>
					<span
						class="inline-flex items-center gap-1.5 rounded-full bg-[var(--status-sim-bg)] px-3 py-1 text-xs font-semibold text-[var(--status-sim)]"
					>
						Local Browser Persistence Active
					</span>
				</div>

				<h1 id="hero-heading" class="mt-4 text-2xl font-bold tracking-tight sm:text-3xl lg:text-4xl">
					Learn visually, verify against real clusters, and master Kubernetes architecture.
				</h1>
				<p class="mt-3 text-sm sm:text-base text-[var(--text-secondary)]">
					Follow a prerequisite-mapped engineering curriculum from Linux namespaces and OCI containers to CKA/CKAD/CKS mastery and multi-cluster SRE.
				</p>

				{#if nextLesson}
					<div class="mt-6 flex flex-wrap items-center gap-3">
						<a
							href={`/lessons/${nextLesson.id}`}
							class="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-primary-hover)]"
						>
							<span>{completedCount === 0 ? 'Start' : 'Continue'}: {nextLesson.title}</span>
							<ArrowRight class="h-4 w-4" aria-hidden="true" />
						</a>
						<a
							href="/tracks"
							class="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2.5 text-sm font-semibold text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
						>
							<Compass class="h-4 w-4" aria-hidden="true" />
							<span>Browse Curriculum Graph</span>
						</a>
					</div>
				{/if}
			</div>

			<!-- Honest Progress Summary Card -->
			<div class="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5">
				<div class="flex items-center justify-between">
					<span class="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
						Curriculum Progress
					</span>
					<span class="text-sm font-bold tabular-nums text-[var(--accent-primary)]">
						{learningState.masteryPercent}%
					</span>
				</div>

				<div
					class="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-surface)]"
					role="progressbar"
					aria-label="Overall lesson completion"
					aria-valuenow={learningState.masteryPercent}
					aria-valuemin={0}
					aria-valuemax={100}
				>
					<div
						class="h-full rounded-full bg-[var(--accent-primary)] transition-all duration-300"
						style={`width: ${learningState.masteryPercent}%`}
					></div>
				</div>

				<dl class="mt-4 grid grid-cols-2 gap-3 text-xs">
					<div class="rounded-lg bg-[var(--bg-surface)] p-3 border border-[var(--border-subtle)]">
						<dt class="text-[var(--text-secondary)]">Lessons Verified</dt>
						<dd class="mt-1 text-lg font-bold tabular-nums">
							{completedCount} / {learningState.totalLessons}
						</dd>
					</div>
					<div class="rounded-lg bg-[var(--bg-surface)] p-3 border border-[var(--border-subtle)]">
						<dt class="text-[var(--text-secondary)]">Active Tracks</dt>
						<dd class="mt-1 text-lg font-bold tabular-nums">{TRACKS.length}</dd>
					</div>
				</dl>
			</div>
		</div>
	</section>

	<!-- Track Roadmap Grid -->
	<section aria-labelledby="tracks-heading">
		<div class="flex flex-wrap items-center justify-between gap-2">
			<div>
				<h2 id="tracks-heading" class="text-xl font-bold tracking-tight">
					Structured Learning Tracks (T0 → T10)
				</h2>
				<p class="mt-1 text-sm text-[var(--text-secondary)]">
					Every track maps prerequisites, interactive diagrams, and official Kubernetes certification domains.
				</p>
			</div>
			<a
				href="/tracks"
				class="text-sm font-semibold text-[var(--accent-primary)] hover:underline"
			>
				Filter by Level & Cert →
			</a>
		</div>

		<div class="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
			{#each TRACKS as track}
				{@const prog = learningState.trackProgress(track.id)}
				<a
					href={`/tracks/${track.id}`}
					class="group flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 transition-colors hover:border-[var(--accent-primary)]"
				>
					<div>
						<div class="flex items-center justify-between gap-2">
							<span class="rounded-md bg-[var(--bg-elevated)] px-2.5 py-1 font-mono text-xs font-semibold text-[var(--accent-primary)]">
								{track.code} · {track.level}
							</span>
							{#if prog.completed === prog.total && prog.total > 0}
								<span class="inline-flex items-center gap-1 text-xs font-semibold text-[var(--status-success)]">
									<CheckCircle2 class="h-4 w-4" aria-hidden="true" />
									Done
								</span>
							{:else}
								<span class="text-xs tabular-nums text-[var(--text-secondary)]">
									{prog.completed}/{prog.total} lessons
								</span>
							{/if}
						</div>

						<h3 class="mt-3 text-base font-semibold group-hover:text-[var(--accent-primary)]">
							{track.title}
						</h3>
						<p class="mt-1.5 text-sm text-[var(--text-secondary)]">
							{track.summary}
						</p>
					</div>

					<div class="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3">
						<div class="flex flex-wrap gap-1.5">
							{#each track.certDomains as cert}
								<span class="rounded bg-[var(--bg-elevated)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
									{cert}
								</span>
							{/each}
						</div>
						<span class="text-xs font-semibold text-[var(--accent-primary)]">Open Track →</span>
					</div>
				</a>
			{/each}
		</div>
	</section>

	<!-- Platform Pillars -->
	<section aria-labelledby="pillars-heading" class="grid gap-4 md:grid-cols-2">
		<div class="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
			<div class="flex items-center gap-2.5 text-sm font-semibold">
				<Cpu class="h-4 w-4 text-[var(--status-sim)]" aria-hidden="true" />
				<span>Interactive Visual Models vs. Real Clusters</span>
			</div>
			<p class="mt-2 text-sm text-[var(--text-secondary)]">
				State-machine diagrams clarify scheduling, Pod probes, CoreDNS, and CSI binding offline. Real lab exercises (Stage 5) connect strictly to ephemeral <code class="text-xs">kind</code> or isolated remote clusters—never silently faked.
			</p>
		</div>
		<div class="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
			<div class="flex items-center gap-2.5 text-sm font-semibold">
				<ShieldCheck class="h-4 w-4 text-[var(--status-success)]" aria-hidden="true" />
				<span>Built for Keyboard, Screen Readers & Offline Study</span>
			</div>
			<p class="mt-2 text-sm text-[var(--text-secondary)]">
				Press <kbd class="rounded border border-[var(--border-strong)] px-1.5 py-0.5 text-xs">Ctrl+K</kbd> for instant search or <kbd class="rounded border border-[var(--border-strong)] px-1.5 py-0.5 text-xs">Alt+1/2/3</kbd> to switch Guided, Explore, and Challenge modes anytime.
			</p>
		</div>
	</section>
</div>
