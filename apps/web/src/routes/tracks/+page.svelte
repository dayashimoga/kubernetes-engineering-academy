<script lang="ts">
	import { CheckCircle2 } from 'lucide-svelte';
	import { TRACKS, TRACK_MAP } from '#lib/data/curriculum.ts';
	import { learningState } from '#lib/stores/learning.svelte.ts';
	import type { CertCode, TrackLevel } from '#lib/types/learning.ts';

	let selectedLevel = $state<'All' | TrackLevel>('All');
	let selectedCert = $state<'All' | CertCode>('All');

	const levels: ('All' | TrackLevel)[] = ['All', 'Beginner', 'Intermediate', 'Advanced', 'Expert'];
	const certs: ('All' | CertCode)[] = ['All', 'KCNA', 'KCSA', 'CKAD', 'CKA', 'CKS'];

	let filteredTracks = $derived(
		TRACKS.filter((t) => {
			if (selectedLevel !== 'All' && t.level !== selectedLevel) return false;
			if (selectedCert !== 'All' && !t.certDomains.includes(selectedCert)) return false;
			return true;
		})
	);
</script>

<svelte:head>
	<title>Curriculum Tracks — Kubernetes Engineering Academy</title>
</svelte:head>

<div class="mx-auto max-w-6xl space-y-6">
	<div>
		<h1 class="text-2xl font-bold tracking-tight sm:text-3xl">Curriculum Graph (Tracks T0–T10)</h1>
		<p class="mt-2 max-w-[68ch] text-sm text-[var(--text-secondary)]">
			Filter by engineering level or CNCF certification domain. Prerequisites are shown clearly without locking experienced engineers out.
		</p>
	</div>

	<div class="flex flex-wrap gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
		<div>
			<p class="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">Level</p>
			<div class="mt-2 flex flex-wrap gap-1.5">
				{#each levels as lvl}
					<button
						type="button"
						onclick={() => (selectedLevel = lvl)}
						aria-pressed={selectedLevel === lvl}
						class="min-h-[36px] rounded-lg px-3 text-xs font-semibold {selectedLevel === lvl
							? 'bg-[var(--accent-primary)] text-[var(--accent-fg)]'
							: 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'}"
					>
						{lvl}
					</button>
				{/each}
			</div>
		</div>

		<div>
			<p class="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">Certification</p>
			<div class="mt-2 flex flex-wrap gap-1.5">
				{#each certs as c}
					<button
						type="button"
						onclick={() => (selectedCert = c)}
						aria-pressed={selectedCert === c}
						class="min-h-[36px] rounded-lg px-3 text-xs font-semibold {selectedCert === c
							? 'bg-[var(--accent-primary)] text-[var(--accent-fg)]'
							: 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'}"
					>
						{c}
					</button>
				{/each}
			</div>
		</div>
	</div>

	<div class="grid gap-4 md:grid-cols-2">
		{#each filteredTracks as track}
			{@const prog = learningState.trackProgress(track.id)}
			<article class="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
				<div class="flex items-center justify-between">
					<span class="font-mono text-xs font-semibold text-[var(--accent-primary)]">
						{track.code} · {track.level}
					</span>
					<span class="text-xs tabular-nums text-[var(--text-secondary)]">
						{#if prog.completed === prog.total && prog.total > 0}
							<span class="inline-flex items-center gap-1 text-[var(--status-success)] font-semibold">
								<CheckCircle2 class="h-3.5 w-3.5" aria-hidden="true" /> Completed
							</span>
						{:else}
							{prog.completed}/{prog.total} lessons
						{/if}
					</span>
				</div>

				<h2 class="mt-2 text-lg font-semibold">{track.title}</h2>
				<p class="mt-1.5 text-sm text-[var(--text-secondary)]">{track.summary}</p>

				{#if track.prerequisites.length > 0}
					<p class="mt-3 text-xs text-[var(--text-secondary)]">
						Prerequisites: {track.prerequisites.map((id) => TRACK_MAP.get(id)?.code ?? id).join(', ')}
					</p>
				{/if}

				<div class="mt-4 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3">
					<div class="flex flex-wrap gap-1">
						{#each track.certDomains as cert}
							<span class="rounded bg-[var(--bg-elevated)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
								{cert}
							</span>
						{/each}
					</div>
					<a href={`/tracks/${track.id}`} class="text-sm font-semibold text-[var(--accent-primary)] hover:underline">
						Explore Lessons →
					</a>
				</div>
			</article>
		{/each}
	</div>
</div>
