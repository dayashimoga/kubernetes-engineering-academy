<script lang="ts">
	import { ArrowRight, CheckCircle2, Network, Table2 } from 'lucide-svelte';
	import { TRACKS, TRACK_MAP } from '#lib/data/curriculum.ts';
	import {
		buildTrackGraph,
		getDownstreamIds,
		getUpstreamIds,
		matchesCertFilter
	} from '#lib/graph/knowledge-graph.ts';
	import { learningState } from '#lib/stores/learning.svelte.ts';
	import type { CertCode } from '#lib/types/learning.ts';

	const graph = buildTrackGraph(TRACKS);
	const certs: ('All' | CertCode)[] = ['All', 'KCNA', 'KCSA', 'CKAD', 'CKA', 'CKS'];

	let selectedCert = $state<'All' | CertCode>('All');
	let selectedId = $state<string>(TRACKS[0]?.id ?? 't0-linux-networking');
	let showTable = $state(false);

	const CARD_W = 220;
	const CARD_H = 92;
	const GAP_X = 64;
	const GAP_Y = 28;
	const PAD = 24;

	function nodePos(layer: number, row: number) {
		return {
			x: PAD + layer * (CARD_W + GAP_X),
			y: PAD + row * (CARD_H + GAP_Y)
		};
	}

	let svgWidth = $derived(PAD * 2 + (graph.maxLayer + 1) * CARD_W + graph.maxLayer * GAP_X);
	let svgHeight = $derived(PAD * 2 + graph.maxRows * CARD_H + Math.max(0, graph.maxRows - 1) * GAP_Y);

	let nodeMap = $derived(new Map(graph.nodes.map((n) => [n.id, n])));
	let selectedNode = $derived(nodeMap.get(selectedId) ?? graph.nodes[0]);
	let upstream = $derived(getUpstreamIds(selectedId, graph.edges));
	let downstream = $derived(getDownstreamIds(selectedId, graph.edges));
</script>

<svelte:head>
	<title>Knowledge Graph — Kubernetes Engineering Academy</title>
</svelte:head>

<div class="mx-auto max-w-[1600px] space-y-6">
	<header class="flex flex-wrap items-start justify-between gap-4">
		<div>
			<div class="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-subtle)] px-3 py-1 text-xs font-semibold text-[var(--accent-primary)]">
				<Network class="h-3.5 w-3.5" aria-hidden="true" />
				<span>Prerequisite Knowledge DAG</span>
			</div>
			<h1 class="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
				Interactive Curriculum Knowledge Graph
			</h1>
			<p class="mt-1.5 max-w-[68ch] text-sm text-[var(--text-secondary)]">
				Select any track to inspect its upstream prerequisites and downstream unlocks, or filter by certification path.
			</p>
		</div>

		<button
			type="button"
			onclick={() => (showTable = !showTable)}
			aria-pressed={showTable}
			class="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 text-xs font-semibold hover:border-[var(--accent-primary)]"
		>
			<Table2 class="h-4 w-4" aria-hidden="true" />
			<span>{showTable ? 'Visual Graph' : 'Accessible Dependency Table'}</span>
		</button>
	</header>

	<!-- Certification Filter -->
	<div class="flex flex-wrap items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
		<span class="px-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
			Highlight Cert Path:
		</span>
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

	<div class="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
		<!-- Graph or Accessible Table -->
		{#if showTable}
			<div class="overflow-x-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
				<table class="w-full text-left text-xs sm:text-sm">
					<thead class="bg-[var(--bg-elevated)] text-[var(--text-secondary)]">
						<tr>
							<th class="px-4 py-3 font-semibold">Track</th>
							<th class="px-4 py-3 font-semibold">Level</th>
							<th class="px-4 py-3 font-semibold">Prerequisites</th>
							<th class="px-4 py-3 font-semibold">Certifications</th>
							<th class="px-4 py-3 font-semibold">Progress</th>
						</tr>
					</thead>
					<tbody class="divide-y divide-[var(--border-subtle)]">
						{#each graph.nodes as node}
							{@const prog = learningState.trackProgress(node.id)}
							<tr class={matchesCertFilter(node, selectedCert) ? '' : 'bg-[var(--bg-canvas)]'}>
								<td class="px-4 py-3 font-semibold">
									<a href={node.href} class="text-[var(--accent-primary)] hover:underline">
										{node.code}: {node.title}
									</a>
								</td>
								<td class="px-4 py-3 text-[var(--text-secondary)]">{node.level}</td>
								<td class="px-4 py-3 text-[var(--text-secondary)]">
									{node.prerequisites.length === 0
										? 'None (Entry)'
										: node.prerequisites.map((p) => TRACK_MAP.get(p)?.code ?? p).join(', ')}
								</td>
								<td class="px-4 py-3 text-[var(--text-secondary)]">{node.certDomains.join(', ')}</td>
								<td class="px-4 py-3 tabular-nums">{prog.completed}/{prog.total}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		{:else}
			<section
				aria-label="Interactive prerequisite DAG canvas"
				class="overflow-x-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3"
			>
				<div class="relative" style={`width: ${svgWidth}px; height: ${svgHeight}px;`}>
					<svg
						width={svgWidth}
						height={svgHeight}
						class="pointer-events-none absolute inset-0"
						aria-hidden="true"
					>
						{#each graph.edges as edge}
							{@const fromN = nodeMap.get(edge.from)}
							{@const toN = nodeMap.get(edge.to)}
							{#if fromN && toN}
								{@const p1 = nodePos(fromN.layer, fromN.row)}
								{@const p2 = nodePos(toN.layer, toN.row)}
								{@const x1 = p1.x + CARD_W}
								{@const y1 = p1.y + CARD_H / 2}
								{@const x2 = p2.x}
								{@const y2 = p2.y + CARD_H / 2}
								{@const mx = (x1 + x2) / 2}
								{@const highlighted =
									edge.to === selectedId ||
									edge.from === selectedId ||
									(upstream.has(edge.from) && upstream.has(edge.to)) ||
									(downstream.has(edge.from) && downstream.has(edge.to))}
								<path
									d={`M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`}
									fill="none"
									stroke={highlighted ? 'var(--accent-primary)' : 'var(--border-strong)'}
									stroke-width={highlighted ? 2.5 : 1.5}
								/>
							{/if}
						{/each}
					</svg>

					{#each graph.nodes as node}
						{@const pos = nodePos(node.layer, node.row)}
						{@const prog = learningState.trackProgress(node.id)}
						{@const isSelected = node.id === selectedId}
						{@const isUpstream = upstream.has(node.id)}
						{@const isDownstream = downstream.has(node.id)}
						{@const certMatch = matchesCertFilter(node, selectedCert)}
						<button
							type="button"
							onclick={() => (selectedId = node.id)}
							aria-pressed={isSelected}
							style={`left: ${pos.x}px; top: ${pos.y}px; width: ${CARD_W}px; height: ${CARD_H}px;`}
							class="absolute flex flex-col justify-between rounded-xl border p-3 text-left transition-colors {isSelected
								? 'border-[var(--accent-primary)] bg-[var(--accent-subtle)]'
								: isUpstream || isDownstream
									? 'border-[var(--border-strong)] bg-[var(--bg-elevated)]'
									: 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'} {certMatch
								? ''
								: 'border-dashed'}"
						>
							<div class="flex items-center justify-between gap-1">
								<span class="font-mono text-xs font-bold text-[var(--accent-primary)]">
									{node.code} · {node.level}
								</span>
								{#if prog.completed === prog.total && prog.total > 0}
									<CheckCircle2 class="h-3.5 w-3.5 text-[var(--status-success)]" aria-hidden="true" />
								{:else}
									<span class="text-[11px] tabular-nums text-[var(--text-secondary)]">
										{prog.completed}/{prog.total}
									</span>
								{/if}
							</div>
							<span class="line-clamp-2 text-xs font-semibold text-[var(--text-primary)]">
								{node.title}
							</span>
						</button>
					{/each}
				</div>
			</section>
		{/if}

		<!-- Inspector Panel -->
		{#if selectedNode}
			<aside
				aria-label="Selected track inspector"
				class="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4 h-fit"
			>
				<div>
					<span class="font-mono text-xs font-semibold text-[var(--accent-primary)]">
						{selectedNode.code} · {selectedNode.level}
					</span>
					<h2 class="mt-1 text-lg font-bold">{selectedNode.title}</h2>
					<div class="mt-2 flex flex-wrap gap-1.5">
						{#each selectedNode.certDomains as cert}
							<span class="rounded bg-[var(--bg-elevated)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
								{cert}
							</span>
						{/each}
					</div>
				</div>

				<div>
					<h3 class="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
						Upstream Prerequisites ({upstream.size})
					</h3>
					{#if upstream.size === 0}
						<p class="mt-1 text-xs text-[var(--text-secondary)]">Entry track — no prerequisites required.</p>
					{:else}
						<ul class="mt-1.5 space-y-1">
							{#each [...upstream] as uid}
								{@const u = TRACK_MAP.get(uid)}
								{#if u}
									<li>
										<button
											type="button"
											onclick={() => (selectedId = u.id)}
											class="text-xs font-medium text-[var(--accent-primary)] hover:underline"
										>
											{u.code}: {u.title}
										</button>
									</li>
								{/if}
							{/each}
						</ul>
					{/if}
				</div>

				<div>
					<h3 class="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
						Unlocks Downstream ({downstream.size})
					</h3>
					{#if downstream.size === 0}
						<p class="mt-1 text-xs text-[var(--text-secondary)]">Capstone track.</p>
					{:else}
						<ul class="mt-1.5 space-y-1">
							{#each [...downstream] as did}
								{@const d = TRACK_MAP.get(did)}
								{#if d}
									<li>
										<button
											type="button"
											onclick={() => (selectedId = d.id)}
											class="text-xs font-medium text-[var(--accent-primary)] hover:underline"
										>
											{d.code}: {d.title}
										</button>
									</li>
								{/if}
							{/each}
						</ul>
					{/if}
				</div>

				<a
					href={selectedNode.href}
					class="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-sm font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-primary-hover)]"
				>
					<span>Open {selectedNode.code} Lessons</span>
					<ArrowRight class="h-4 w-4" aria-hidden="true" />
				</a>
			</aside>
		{/if}
	</div>
</div>
