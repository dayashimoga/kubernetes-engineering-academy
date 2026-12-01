<script lang="ts">
	import '@xyflow/svelte/dist/style.css';
	import {
		Background,
		Controls,
		MarkerType,
		SvelteFlow,
		type Edge,
		type Node,
		type NodeTypes
	} from '@xyflow/svelte';
	import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw, Table2 } from 'lucide-svelte';
	import SimNodeCard from '#lib/components/SimNodeCard.svelte';
	import type { SimFrame, SimNodeState } from '#lib/sim/types.ts';

	let {
		title,
		frames
	}: {
		title: string;
		frames: SimFrame[];
	} = $props();

	let stepIndex = $state(0);
	let playing = $state(false);
	let showTable = $state(false);

	const nodeTypes: NodeTypes = {
		simNode: SimNodeCard as unknown as NodeTypes[string]
	};

	let safeIndex = $derived(Math.min(stepIndex, Math.max(0, frames.length - 1)));
	let currentFrame = $derived(frames[safeIndex] ?? frames[0]);

	function edgeStroke(state: SimNodeState | undefined): string {
		if (state === 'error') return 'var(--status-error)';
		if (state === 'warning') return 'var(--status-warn)';
		if (state === 'healthy') return 'var(--status-success)';
		if (state === 'active') return 'var(--accent-primary)';
		return 'var(--border-strong)';
	}

	let flowNodes = $derived<Node[]>(
		(currentFrame?.nodes ?? []).map((n) => ({
			id: n.id,
			type: 'simNode',
			position: { x: n.x, y: n.y },
			data: {
				label: n.label,
				role: n.role,
				simState: n.state
			}
		}))
	);

	let flowEdges = $derived<Edge[]>(
		(currentFrame?.edges ?? []).map((e) => ({
			id: e.id,
			source: e.source,
			target: e.target,
			label: e.label,
			animated: Boolean(e.animated),
			style: `stroke: ${edgeStroke(e.state)}; stroke-width: 2px;`,
			labelStyle: 'fill: var(--text-primary); font-size: 11px; font-weight: 600;',
			labelBgStyle: 'fill: var(--bg-surface); fill-opacity: 0.92;',
			markerEnd: {
				type: MarkerType.ArrowClosed,
				color: edgeStroke(e.state)
			}
		}))
	);

	$effect(() => {
		frames;
		if (stepIndex >= frames.length) {
			stepIndex = 0;
		}
	});

	$effect(() => {
		if (!playing || frames.length <= 1) return;
		const timer = window.setInterval(() => {
			if (safeIndex < frames.length - 1) {
				stepIndex = safeIndex + 1;
			} else {
				playing = false;
			}
		}, 1900);
		return () => window.clearInterval(timer);
	});
</script>

<section
	aria-label={title}
	class="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4"
>
	<div class="flex flex-wrap items-center justify-between gap-3">
		<div class="flex flex-wrap items-center gap-2">
			<span
				class="inline-flex items-center rounded-full bg-[var(--status-sim-bg)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--status-sim)]"
			>
				Interactive Simulation
			</span>
			<span class="text-xs tabular-nums text-[var(--text-secondary)]">
				Frame {safeIndex + 1} / {frames.length}
			</span>
		</div>

		<button
			type="button"
			onclick={() => (showTable = !showTable)}
			aria-pressed={showTable}
			class="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-xs font-semibold hover:border-[var(--accent-primary)]"
		>
			<Table2 class="h-3.5 w-3.5" aria-hidden="true" />
			<span>{showTable ? 'Interactive Canvas' : 'Accessible State Table'}</span>
		</button>
	</div>

	{#if showTable && currentFrame}
		<div class="overflow-x-auto rounded-xl border border-[var(--border-subtle)]">
			<table class="w-full text-left text-xs sm:text-sm">
				<thead class="bg-[var(--bg-elevated)] text-[var(--text-secondary)]">
					<tr>
						<th class="px-3 py-2 font-semibold">Component</th>
						<th class="px-3 py-2 font-semibold">State</th>
						<th class="px-3 py-2 font-semibold">Role / Status</th>
					</tr>
				</thead>
				<tbody class="divide-y divide-[var(--border-subtle)]">
					{#each currentFrame.nodes as node}
						<tr>
							<td class="px-3 py-2 font-semibold">{node.label}</td>
							<td class="px-3 py-2 font-mono text-xs uppercase">{node.state}</td>
							<td class="px-3 py-2 text-[var(--text-secondary)]">{node.role}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{:else}
		<div class="kea-flow-wrap h-[360px] w-full overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
			<SvelteFlow
				nodes={flowNodes}
				edges={flowEdges}
				{nodeTypes}
				fitView
				nodesConnectable={false}
				elementsSelectable={true}
				proOptions={{ hideAttribution: true }}
			>
				<Background />
				<Controls showLock={false} />
			</SvelteFlow>
		</div>
	{/if}

	<!-- Step Summary & Event Log -->
	{#if currentFrame}
		<div
			aria-live="polite"
			class="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 space-y-2"
		>
			<p class="text-sm font-semibold text-[var(--text-primary)]">{currentFrame.title}</p>
			<p class="text-xs sm:text-sm text-[var(--text-secondary)]">{currentFrame.summary}</p>
			{#if currentFrame.eventLog.length > 0}
				<div class="mt-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 font-mono text-[11px] text-[var(--text-primary)] space-y-1">
					{#each currentFrame.eventLog as evt}
						<p>{evt}</p>
					{/each}
				</div>
			{/if}
		</div>
	{/if}

	<!-- Playback Toolbar -->
	<div class="flex flex-wrap items-center justify-between gap-2">
		<div class="flex items-center gap-2" role="toolbar" aria-label="Simulation playback controls">
			<button
				type="button"
				onclick={() => {
					playing = false;
					stepIndex = Math.max(0, safeIndex - 1);
				}}
				disabled={safeIndex === 0}
				aria-label="Previous simulation frame"
				class="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 disabled:opacity-40"
			>
				<ChevronLeft class="h-4 w-4" aria-hidden="true" />
			</button>
			<button
				type="button"
				onclick={() => (playing = !playing)}
				disabled={frames.length <= 1}
				aria-label={playing ? 'Pause simulation' : 'Play simulation'}
				class="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3.5 text-xs font-semibold text-[var(--accent-fg)] disabled:opacity-40"
			>
				{#if playing}
					<Pause class="h-3.5 w-3.5" aria-hidden="true" />
					<span>Pause</span>
				{:else}
					<Play class="h-3.5 w-3.5" aria-hidden="true" />
					<span>Play</span>
				{/if}
			</button>
			<button
				type="button"
				onclick={() => {
					playing = false;
					stepIndex = Math.min(frames.length - 1, safeIndex + 1);
				}}
				disabled={safeIndex >= frames.length - 1}
				aria-label="Next simulation frame"
				class="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 disabled:opacity-40"
			>
				<ChevronRight class="h-4 w-4" aria-hidden="true" />
			</button>
			<button
				type="button"
				onclick={() => {
					playing = false;
					stepIndex = 0;
				}}
				aria-label="Reset simulation"
				class="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5"
			>
				<RotateCcw class="h-4 w-4" aria-hidden="true" />
			</button>
		</div>
	</div>
</section>

<style>
	:global(.kea-flow-wrap .svelte-flow__controls button) {
		background-color: var(--bg-surface);
		color: var(--text-primary);
		border-color: var(--border-subtle);
	}
</style>
