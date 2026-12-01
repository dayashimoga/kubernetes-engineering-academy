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

	// Networking & DNS params
	let selectorMatches = $state(true);
	let defaultDenyEgress = $state(false);
	let allowDns53 = $state(true);
	let ndots = $state(5);

	// CSI Storage params
	let volumeBindingMode = $state<'Immediate' | 'WaitForFirstConsumer'>('WaitForFirstConsumer');
	let podZone = $state('zone-a');
	let volumeZone = $state('zone-b');
	let reclaimPolicy = $state<'Retain' | 'Delete'>('Retain');

	// RBAC + PSS params
	let hasRoleBind = $state(true);
	let runAsNonRoot = $state(true);
	let allowPrivEsc = $state(false);
	let dropAllCaps = $state(true);

	// HPA Autoscaling params
	let hpaCurrentReplicas = $state(2);
	let hpaCpuUtil = $state(140);
	let hpaTargetPct = $state(70);
	let hpaHasCpuReq = $state(true);
	let hpaMin = $state(2);
	let hpaMax = $state(10);

	// Rollout Recovery params
	let rollReplicas = $state(4);
	let rollMaxSurge = $state(1);
	let rollMaxUnavail = $state(0);
	let rollV2Healthy = $state(true);
	let rollUndo = $state(true);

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
					volumeBindingMode,
					podZone,
					volumeZone,
					reclaimPolicy
				});
			case 'rbac-pss':
				return simulateRbacPss({
					hasRoleBind,
					runAsNonRoot,
					allowPrivEsc,
					dropAllCaps
				});
			case 'hpa-autoscaling':
				return simulateHpaAutoscaling({
					currentReplicas: hpaCurrentReplicas,
					cpuUtilizationPct: hpaCpuUtil,
					targetPct: hpaTargetPct,
					hasCpuRequest: hpaHasCpuReq,
					minReplicas: hpaMin,
					maxReplicas: hpaMax
				});
			case 'rollout-recovery':
				return simulateRolloutRecovery({
					replicas: rollReplicas,
					maxSurge: rollMaxSurge,
					maxUnavailable: rollMaxUnavail,
					v2Healthy: rollV2Healthy,
					rollbackOnFail: rollUndo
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

	let hpaDesired = $derived(
		hpaHasCpuReq
			? Math.max(
					hpaMin,
					Math.min(hpaMax, Math.ceil(hpaCurrentReplicas * (hpaCpuUtil / Math.max(1, hpaTargetPct))))
				)
			: hpaCurrentReplicas
	);

	let hpaGaugeBars = $derived<GaugeBar[]>([
		{
			label: 'Observed CPU Utilization vs Target',
			value: hpaHasCpuReq ? hpaCpuUtil : 0,
			max: Math.max(100, hpaCpuUtil),
			unit: '%',
			status: !hpaHasCpuReq ? 'error' : hpaCpuUtil > hpaTargetPct ? 'warning' : 'healthy'
		},
		{
			label: 'Desired Replicas vs Max Ceiling',
			value: hpaDesired,
			max: hpaMax,
			unit: '',
			status: !hpaHasCpuReq ? 'error' : hpaDesired === hpaMax ? 'warning' : 'healthy'
		}
	]);

	let rolloutGaugeBars = $derived<GaugeBar[]>([
		{
			label: 'Minimum Preserved Healthy Capacity',
			value: Math.max(0, rollReplicas - rollMaxUnavail),
			max: rollReplicas,
			unit: ' pods',
			status: rollMaxUnavail >= rollReplicas ? 'error' : rollV2Healthy ? 'healthy' : 'warning'
		},
		{
			label: 'Peak Surge Pod Count',
			value: rollReplicas + rollMaxSurge,
			max: rollReplicas + 3,
			unit: ' pods',
			status: 'healthy'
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
				{:else if data.sim.id === 'networking-dns'}
					<div class="space-y-3 text-xs">
						<label class="block space-y-1">
							<span class="font-medium">Pod ndots Threshold: {ndots}</span>
							<input type="range" min="1" max="5" bind:value={ndots} class="w-full accent-[var(--accent-primary)]" />
						</label>
						<label class="flex items-center gap-2">
							<input type="checkbox" bind:checked={selectorMatches} />
							<span>Service spec.selector matches Pod labels</span>
						</label>
						<label class="flex items-center gap-2">
							<input type="checkbox" bind:checked={defaultDenyEgress} />
							<span>Apply Default-Deny Egress NetworkPolicy</span>
						</label>
						<label class="flex items-center gap-2">
							<input type="checkbox" bind:checked={allowDns53} />
							<span>Explicitly allow UDP/TCP 53 to CoreDNS</span>
						</label>
					</div>
				{:else if data.sim.id === 'csi-storage'}
					<div class="space-y-3 text-xs">
						<label class="block space-y-1">
							<span class="font-medium">StorageClass volumeBindingMode</span>
							<select
								bind:value={volumeBindingMode}
								class="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-2 text-xs text-[var(--text-primary)]"
							>
								<option value="WaitForFirstConsumer">WaitForFirstConsumer</option>
								<option value="Immediate">Immediate</option>
							</select>
						</label>
						<label class="block space-y-1">
							<span class="font-medium">Scheduled Pod Zone</span>
							<select
								bind:value={podZone}
								class="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-2 text-xs text-[var(--text-primary)]"
							>
								<option value="zone-a">zone-a</option>
								<option value="zone-b">zone-b</option>
							</select>
						</label>
						<label class="block space-y-1">
							<span class="font-medium">Immediate Provisioned Volume Zone</span>
							<select
								bind:value={volumeZone}
								class="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-2 text-xs text-[var(--text-primary)]"
							>
								<option value="zone-a">zone-a</option>
								<option value="zone-b">zone-b</option>
							</select>
						</label>
						<label class="block space-y-1">
							<span class="font-medium">Reclaim Policy</span>
							<select
								bind:value={reclaimPolicy}
								class="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-2 text-xs text-[var(--text-primary)]"
							>
								<option value="Retain">Retain</option>
								<option value="Delete">Delete</option>
							</select>
						</label>
					</div>
				{:else if data.sim.id === 'rbac-pss'}
					<div class="space-y-3 text-xs">
						<label class="flex items-center gap-2">
							<input type="checkbox" bind:checked={hasRoleBind} />
							<span>RoleBinding grants pods/create</span>
						</label>
						<label class="flex items-center gap-2">
							<input type="checkbox" bind:checked={runAsNonRoot} />
							<span>PSS: runAsNonRoot: true</span>
						</label>
						<label class="flex items-center gap-2">
							<input type="checkbox" bind:checked={allowPrivEsc} />
							<span>Fault: allowPrivilegeEscalation: true</span>
						</label>
						<label class="flex items-center gap-2">
							<input type="checkbox" bind:checked={dropAllCaps} />
							<span>PSS: capabilities.drop: ["ALL"]</span>
						</label>
					</div>
				{:else if data.sim.id === 'hpa-autoscaling'}
					<div class="space-y-3 text-xs">
						<label class="block space-y-1">
							<span class="font-medium">Current Replicas: {hpaCurrentReplicas}</span>
							<input type="range" min="1" max="6" bind:value={hpaCurrentReplicas} class="w-full accent-[var(--accent-primary)]" />
						</label>
						<label class="block space-y-1">
							<span class="font-medium">Observed CPU Utilization: {hpaCpuUtil}%</span>
							<input type="range" min="20" max="280" step="10" bind:value={hpaCpuUtil} class="w-full accent-[var(--accent-primary)]" />
						</label>
						<label class="block space-y-1">
							<span class="font-medium">Target CPU Utilization: {hpaTargetPct}%</span>
							<input type="range" min="30" max="90" step="10" bind:value={hpaTargetPct} class="w-full accent-[var(--accent-primary)]" />
						</label>
						<label class="flex items-center gap-2">
							<input type="checkbox" bind:checked={hpaHasCpuReq} />
							<span>Pod defines resources.requests.cpu</span>
						</label>
					</div>
				{:else if data.sim.id === 'rollout-recovery'}
					<div class="space-y-3 text-xs">
						<label class="block space-y-1">
							<span class="font-medium">Target Replicas: {rollReplicas}</span>
							<input type="range" min="2" max="6" bind:value={rollReplicas} class="w-full accent-[var(--accent-primary)]" />
						</label>
						<label class="block space-y-1">
							<span class="font-medium">maxSurge: {rollMaxSurge}</span>
							<input type="range" min="0" max="2" bind:value={rollMaxSurge} class="w-full accent-[var(--accent-primary)]" />
						</label>
						<label class="block space-y-1">
							<span class="font-medium">maxUnavailable: {rollMaxUnavail}</span>
							<input type="range" min="0" max="2" bind:value={rollMaxUnavail} class="w-full accent-[var(--accent-primary)]" />
						</label>
						<label class="flex items-center gap-2">
							<input type="checkbox" bind:checked={rollV2Healthy} />
							<span>v2 Pods pass readinessProbe</span>
						</label>
						<label class="flex items-center gap-2">
							<input type="checkbox" bind:checked={rollUndo} />
							<span>Trigger kubectl rollout undo on failure</span>
						</label>
					</div>
				{/if}
			</div>

			{#if data.sim.id === 'pod-lifecycle'}
				<D3BarGauge title="D3 cgroups v2 Memory Budget" bars={podGaugeBars} />
			{:else if data.sim.id === 'scheduler'}
				<D3BarGauge title="D3 Node Allocatable Capacity" bars={schedulerGaugeBars} />
			{:else if data.sim.id === 'hpa-autoscaling'}
				<D3BarGauge title="D3 HPA Scaling Telemetry" bars={hpaGaugeBars} />
			{:else if data.sim.id === 'rollout-recovery'}
				<D3BarGauge title="D3 Rollout Availability Budget" bars={rolloutGaugeBars} />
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
