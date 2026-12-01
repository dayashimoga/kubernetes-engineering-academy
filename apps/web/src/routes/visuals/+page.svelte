<script lang="ts">
	import { Cpu, SlidersHorizontal } from 'lucide-svelte';
	import SimulationCanvas from '#lib/components/SimulationCanvas.svelte';
	import { SIMULATORS, simulateControlPlane } from '#lib/sim/engines.ts';

	let replicas = $state(3);
	let schedulerDown = $state(false);
	let apiAuthValid = $state(true);

	let previewFrames = $derived(
		simulateControlPlane({
			replicas,
			schedulerDown,
			apiAuthValid
		})
	);
</script>

<svelte:head>
	<title>Interactive Visualizations — Kubernetes Engineering Academy</title>
</svelte:head>

<div class="mx-auto max-w-[1600px] space-y-8">
	<header class="max-w-[68ch]">
		<div class="inline-flex items-center gap-1.5 rounded-full bg-[var(--status-sim-bg)] px-3 py-1 text-xs font-semibold text-[var(--status-sim)]">
			<Cpu class="h-3.5 w-3.5" aria-hidden="true" />
			<span>Interactive Simulation Lab</span>
		</div>
		<h1 class="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
			Interactive Kubernetes Visual Simulators
		</h1>
		<p class="mt-2 text-sm sm:text-base text-[var(--text-secondary)]">
			Experiment with control-plane mechanics, failure injection, scheduling predicates, DNS routing, and autoscaling deterministically in your browser.
		</p>
	</header>

	<!-- Live Control Plane Preview -->
	<section aria-labelledby="live-preview-heading" class="space-y-4">
		<div class="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
			<div class="flex items-center gap-2">
				<SlidersHorizontal class="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
				<h2 id="live-preview-heading" class="text-sm font-semibold">
					Live Control-Plane Parameters
				</h2>
			</div>

			<div class="flex flex-wrap items-center gap-4 text-xs">
				<label class="flex items-center gap-2 font-medium">
					<span>Replicas: {replicas}</span>
					<input type="range" min="1" max="6" bind:value={replicas} class="accent-[var(--accent-primary)]" />
				</label>
				<label class="flex items-center gap-2 font-medium">
					<input type="checkbox" bind:checked={schedulerDown} />
					<span>Fault: Scheduler Down</span>
				</label>
				<label class="flex items-center gap-2 font-medium">
					<input type="checkbox" bind:checked={apiAuthValid} />
					<span>RBAC Auth Valid</span>
				</label>
			</div>
		</div>

		<SimulationCanvas title="Control Plane & Declarative Reconciliation" frames={previewFrames} />
	</section>

	<!-- All 8 Simulators Directory -->
	<section aria-labelledby="sim-catalog-heading">
		<h2 id="sim-catalog-heading" class="text-lg font-semibold">All 8 Kubernetes Simulators</h2>
		<div class="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
			{#each SIMULATORS as sim}
				<article class="flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
					<div>
						<div class="flex items-center justify-between gap-2">
							<span class="rounded bg-[var(--bg-elevated)] px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--accent-primary)]">
								{sim.trackCode} · {sim.category}
							</span>
						</div>
						<h3 class="mt-3 text-base font-semibold">{sim.title}</h3>
						<p class="mt-1.5 text-xs sm:text-sm text-[var(--text-secondary)]">{sim.subtitle}</p>
					</div>

					<div class="mt-4 border-t border-[var(--border-subtle)] pt-3">
						<a
							href={`/lessons/${sim.lessonId}?layout=diagram`}
							class="text-xs font-semibold text-[var(--accent-primary)] hover:underline"
						>
							Open in Lesson ({sim.trackCode}) →
						</a>
					</div>
				</article>
			{/each}
		</div>
	</section>
</div>
