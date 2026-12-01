<script lang="ts">
	import type { CertCode, ScenarioCategory } from '@kea/contracts';
	import { ArrowRight, Clock, Flame, ShieldAlert } from 'lucide-svelte';
	import { SCENARIO_CATEGORIES, SCENARIOS } from '#lib/data/scenarios.ts';

	let selectedCategory = $state<'all' | ScenarioCategory>('all');
	let selectedCert = $state<'ALL' | CertCode>('ALL');

	const certs: ('ALL' | CertCode)[] = ['ALL', 'KCNA', 'KCSA', 'CKAD', 'CKA', 'CKS'];

	let filtered = $derived(
		SCENARIOS.filter((s) => {
			if (selectedCategory !== 'all' && s.category !== selectedCategory) return false;
			if (selectedCert !== 'ALL' && !s.certDomains.includes(selectedCert)) return false;
			return true;
		})
	);
</script>

<svelte:head>
	<title>Production Incident Scenarios — KEA</title>
</svelte:head>

<div class="mx-auto max-w-[1600px] space-y-6">
	<header class="flex flex-wrap items-end justify-between gap-4">
		<div>
			<div class="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1 text-xs font-semibold text-[var(--accent-primary)]">
				<Flame class="h-3.5 w-3.5" aria-hidden="true" />
				<span>Deterministic Fault Injection &amp; Objective Grader</span>
			</div>
			<h1 class="mt-2 text-2xl sm:text-3xl font-bold tracking-tight">Real-World Incident Scenarios</h1>
			<p class="mt-1 max-w-3xl text-sm text-[var(--text-secondary)]">
				Deploy realistic production failures onto real ephemeral Kubernetes clusters, inspect live events and
				logs, apply fixes, and validate recovery strictly against live Kubernetes API state.
			</p>
		</div>
	</header>

	<!-- Category & Certification Filters -->
	<div class="flex flex-col gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
		<div class="flex flex-wrap items-center gap-2" role="group" aria-label="Filter scenarios by domain">
			<button
				type="button"
				onclick={() => (selectedCategory = 'all')}
				aria-pressed={selectedCategory === 'all'}
				class="min-h-[38px] rounded-lg px-3 text-xs font-semibold transition-colors {selectedCategory === 'all'
					? 'bg-[var(--accent-primary)] text-[var(--accent-fg)]'
					: 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}"
			>
				All Domains ({SCENARIOS.length})
			</button>
			{#each SCENARIO_CATEGORIES as cat}
				<button
					type="button"
					onclick={() => (selectedCategory = cat.id)}
					aria-pressed={selectedCategory === cat.id}
					class="min-h-[38px] rounded-lg px-3 text-xs font-semibold transition-colors {selectedCategory === cat.id
						? 'bg-[var(--accent-primary)] text-[var(--accent-fg)]'
						: 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}"
				>
					{cat.label}
				</button>
			{/each}
		</div>

		<div class="flex flex-wrap items-center gap-2" role="group" aria-label="Filter scenarios by certification">
			{#each certs as c}
				<button
					type="button"
					onclick={() => (selectedCert = c)}
					aria-pressed={selectedCert === c}
					class="min-h-[34px] rounded-md border px-2.5 text-[11px] font-semibold {selectedCert === c
						? 'border-[var(--accent-primary)] bg-[var(--accent-subtle)] text-[var(--accent-primary)]'
						: 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]'}"
				>
					{c === 'ALL' ? 'All Certs' : c}
				</button>
			{/each}
		</div>
	</div>

	<!-- Scenario Cards Grid -->
	<div class="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
		{#each filtered as scn}
			<a
				href={`/scenarios/${scn.id}`}
				class="group flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 transition-colors hover:border-[var(--accent-primary)]"
			>
				<div class="space-y-3">
					<div class="flex flex-wrap items-center justify-between gap-2 text-xs">
						<span class="rounded-full bg-[var(--accent-subtle)] px-2.5 py-0.5 font-semibold uppercase tracking-wide text-[var(--accent-primary)]">
							{scn.category}
						</span>
						<span class="font-semibold capitalize text-[var(--text-secondary)]">
							{scn.difficulty} · {scn.runtime === 'remote_isolated' ? 'Remote Isolated' : 'Local kind'}
						</span>
					</div>

					<h2 class="text-base font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)]">
						{scn.title}
					</h2>

					<p class="text-xs leading-relaxed text-[var(--text-secondary)]">
						{scn.symptoms[0]}
					</p>
				</div>

				<div class="mt-4 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3 text-xs">
					<div class="flex items-center gap-3 text-[var(--text-secondary)]">
						<span class="inline-flex items-center gap-1">
							<Clock class="h-3.5 w-3.5" aria-hidden="true" />
							{scn.estimatedMinutes}m
						</span>
						<span>{scn.certDomains.join(' · ')}</span>
					</div>
					<span class="inline-flex items-center gap-1 font-semibold text-[var(--accent-primary)]">
						<span>Diagnose</span>
						<ArrowRight class="h-3.5 w-3.5" aria-hidden="true" />
					</span>
				</div>
			</a>
		{/each}
	</div>

	{#if filtered.length === 0}
		<div class="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center">
			<ShieldAlert class="mx-auto h-7 w-7 text-[var(--text-muted)]" aria-hidden="true" />
			<p class="mt-2 text-sm font-semibold">No scenarios match these filters.</p>
		</div>
	{/if}
</div>
