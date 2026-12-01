<script lang="ts">
	import { ArrowLeft, BookOpen, SlidersHorizontal } from 'lucide-svelte';
	import D3BarGauge, { type GaugeBar } from '#lib/components/D3BarGauge.svelte';
	import SimulationCanvas from '#lib/components/SimulationCanvas.svelte';
	import {
		simulateControlPlane,
		simulateCsiStorage,
		simulateHpaAutoscaling,
		simulateNetworkingDns,
		simulatePodLifecycle,
		simulateRbacPss,
		simulateRolloutRecovery,
		simulateScheduler
	} from '#lib/sim/engines.ts';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	// Control Plane params
	let cpReplicas = $state(3);
	let cpSchedulerDown = $state(false);
	let cpApiAuthValid = $state(true);

	// Pod Lifecycle params
	let startupDelaySec = $state(5);
	let dependencyHealthy = $state(true);
	let memoryMb = $state(64);
	let memoryLimitMb = $state(128);

	// Scheduler params
	let cpuRequestMillicores = $state(500);
	let taintWorker1 = $state(false);
	let toleratesTaint = $state(false);
	let topologySpread = $state(false);

	// Baseline params for SP3 sims (expanded with dedicated controls in S4-P4-SP3)
	let selectorMatches = $state(true);
	let defaultDenyEgress = $state(false);
	let allowDns53 = $state(true);
	let ndots = $state(5);

	let frames = $derived.by(() => {
		switch (data.sim.id) {
			case 'control-plane':
				return simulateControlPlane({
					replicas: cpReplicas,
					schedulerDown: cpSchedulerDown,
					apiAuthValid: cpApiAuthValid
				});
			case 'pod-lifecycle':
				return simulatePodLifecycle({
					startupDelaySec,
					dependencyHealthy,
					memoryMb,
					memoryLimitMb
				});
			case 'scheduler':
				return simulateScheduler({
					cpuRequestMillicores,
					taintWorker1,
					toleratesTaint,
					topologySpread
				});
			case 'networking-dns':
				return simulateNetworkingDns({
					selectorMatches,
					defaultDenyEgress,
					allowDns53,
					ndots
				});
			case 'csi-storage':
				return simulateCsiStorage({
					volumeBindingMode: 'WaitForFirstConsumer',
					podZone: 'zone-a',
					volumeZone: 'zone-b',
					reclaimPolicy: 'Retain'
				});
			case 'rbac-pss':
				return simulateRbacPss({
					hasRoleBind: true,
					runAsNonRoot: true,
					allowPrivEsc: false,
					dropAllCaps: true
				});
			case 'hpa-autoscaling':
				return simulateHpaAutoscaling({
					currentReplicas: 2,
					cpuUtilizationPct: 140,
					targetPct: 70,
					hasCpuRequest: true,
					minReplicas: 2,
					maxReplicas: 10
				});
			case 'rollout-recovery':
				return simulateRolloutRecovery({
					replicas: 4,
					maxSurge: 1,
					maxUnavailable: 0,
					v2Healthy: true,
					rollbackOnFail: true
				});
		}
	});

	let podGaugeBars = $derived<GaugeBar[]>([
		{
			label: 'Container Memory vs cgroup memory.max',
			value: memoryMb,
			max: memoryLimitMb,
			unit: 'Mi',
			status: memoryMb > memoryLimitMb ? 'error' : memoryMb > memoryLimitMb * 0.8 ? 'warning' : 'healthy'
		}
	]);

	let schedulerGaugeBars = $derived<GaugeBar[]>([
		{
			label: 'worker-1 CPU Request Fit',
			value: cpuRequestMillicores,
			max: 2000,
			unit: 'm',
			status: cpuRequestMillicores > 2000 || (taintWorker1 && !toleratesTaint) ? 'error' : 'healthy'
		},
		{
			label: 'worker-2 CPU Request Fit',
			value: cpuRequestMillicores,
			max: 1000,
			unit: 'm',
			status: cpuRequestMillicores > 1000 ? 'error' : 'healthy'
		}
	]);
</script>

<svelte:head>
	<title>{data.sim.title} — KEA Visuals</title>
</svelte:head>

<div class="mx-auto max-w-[1600px] space-y-6">
	<div class="flex flex-wrap items-center justify-between gap-3">
		<a
			href="/visuals"
			class="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--accent-primary)]"
		>
			<ArrowLeft class="h-4 w-4" aria-hidden="true" />
			<span>All Visual Simulators</span>
		</a>

		<a
			href={`/lessons/${data.sim.lessonId}`}
			class="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 text-xs font-semibold hover:border-[var(--accent-primary)]"
		>
			<BookOpen class="h-3.5 w-3.5" aria-hidden="true" />
			<span>Open Paired Lesson ({data.sim.trackCode})</span>
		</a>
	</div>

	<header class="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
		<span class="font-mono text-xs font-semibold text-[var(--accent-primary)]">
			{data.sim.trackCode} · {data.sim.category}
		</span>
		<h1 class="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">{data.sim.title}</h1>
		<p class="mt-1.5 max-w-[68ch] text-sm text-[var(--text-secondary)]">{data.sim.subtitle}</p>
	</header>

	<div class="grid gap-6 xl:grid-cols-[340px_minmax(0,1fr)]">
		<!-- Interactive Controls & D3 Gauges -->
		<aside class="space-y-4">
			<div class="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
				<div class="flex items-center gap-2">
					<SlidersHorizontal class="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
					<h2 class="text-sm font-semibold">Scenario Parameters & Faults</h2>
				</div>

				{#if data.sim.id === 'control-plane'}
					<div class="space-y-3 text-xs">
						<label class="block space-y-1">
							<span class="font-medium">Desired Replicas: {cpReplicas}</span>
							<input type="range" min="1" max="6" bind:value={cpReplicas} class="w-full accent-[var(--accent-primary)]" />
						</label>
						<label class="flex items-center gap-2">
							<input type="checkbox" bind:checked={cpSchedulerDown} />
							<span>Inject Fault: Stop kube-scheduler</span>
						</label>
						<label class="flex items-center gap-2">
							<input type="checkbox" bind:checked={cpApiAuthValid} />
							<span>RBAC AuthN/AuthZ Valid</span>
						</label>
					</div>
				{:else if data.sim.id === 'pod-lifecycle'}
					<div class="space-y-3 text-xs">
						<label class="block space-y-1">
							<span class="font-medium">Memory Usage: {memoryMb}Mi</span>
							<input type="range" min="32" max="256" step="16" bind:value={memoryMb} class="w-full accent-[var(--accent-primary)]" />
						</label>
						<label class="block space-y-1">
							<span class="font-medium">cgroup Limit (memory.max): {memoryLimitMb}Mi</span>
							<input type="range" min="64" max="256" step="32" bind:value={memoryLimitMb} class="w-full accent-[var(--accent-primary)]" />
						</label>
						<label class="block space-y-1">
							<span class="font-medium">Startup Delay: {startupDelaySec}s</span>
							<input type="range" min="1" max="20" bind:value={startupDelaySec} class="w-full accent-[var(--accent-primary)]" />
						</label>
						<label class="flex items-center gap-2">
							<input type="checkbox" bind:checked={dependencyHealthy} />
							<span>Database Dependency Healthy (/readyz)</span>
						</label>
					</div>
				{:else if data.sim.id === 'scheduler'}
					<div class="space-y-3 text-xs">
						<label class="block space-y-1">
							<span class="font-medium">Pod CPU Request: {cpuRequestMillicores}m</span>
							<input type="range" min="250" max="2500" step="250" bind:value={cpuRequestMillicores} class="w-full accent-[var(--accent-primary)]" />
						</label>
						<label class="flex items-center gap-2">
							<input type="checkbox" bind:checked={taintWorker1} />
							<span>Taint worker-1 (gpu=true:NoSchedule)</span>
						</label>
						<label class="flex items-center gap-2">
							<input type="checkbox" bind:checked={toleratesTaint} />
							<span>Pod includes matching Toleration</span>
						</label>
						<label class="flex items-center gap-2">
							<input type="checkbox" bind:checked={topologySpread} />
							<span>Enable Zone Topology Spread</span>
						</label>
					</div>
				{:else}
					<p class="text-xs text-[var(--text-secondary)]">
						Interactive parameter controls for {data.sim.title} expand in S4-P4-SP3; step through the live flow canvas on the right.
					</p>
				{/if}
			</div>

			{#if data.sim.id === 'pod-lifecycle'}
				<D3BarGauge title="D3 cgroups v2 Memory Budget" bars={podGaugeBars} />
			{:else if data.sim.id === 'scheduler'}
				<D3BarGauge title="D3 Node Allocatable Capacity" bars={schedulerGaugeBars} />
			{/if}

			<nav aria-label="Switch simulator" class="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
				<p class="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">Switch Simulator</p>
				<ul class="mt-2 space-y-1">
					{#each data.allSimulators as item}
						<li>
							<a
								href={`/visuals/${item.id}`}
								aria-current={item.id === data.sim.id ? 'page' : undefined}
								class="block rounded-lg px-2.5 py-1.5 text-xs font-medium {item.id === data.sim.id
									? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] font-semibold'
									: 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'}"
							>
								{item.title}
							</a>
						</li>
					{/each}
				</ul>
			</nav>
		</aside>

		<SimulationCanvas title={data.sim.title} {frames} />
	</div>
</div>
