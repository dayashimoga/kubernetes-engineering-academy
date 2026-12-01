<script lang="ts">
	import '@xyflow/svelte/dist/style.css';
	import type { ArchNode, ArchNodeKind, ArchitectureDesign } from '@kea/contracts';
	import {
		Background,
		Controls,
		MarkerType,
		SvelteFlow,
		type Edge,
		type Node,
		type NodeTypes
	} from '@xyflow/svelte';
	import {
		AlertTriangle,
		CheckCircle2,
		Code2,
		Compass,
		Plus,
		Save,
		ShieldAlert,
		Table2,
		Trash2,
		XCircle
	} from 'lucide-svelte';
	import { saveDesignWithSync } from '#lib/api/studio.ts';
	import ArchNodeCard from '#lib/components/ArchNodeCard.svelte';
	import {
		GUIDED_PROJECTS,
		REFERENCE_BLUEPRINTS,
		exportKubernetesYaml,
		validateArchitectureDesign
	} from '#lib/studio/engine.ts';

	const nodeTypes: NodeTypes = {
		archNode: ArchNodeCard as unknown as NodeTypes[string]
	};

	let design = $state<ArchitectureDesign>(structuredClone(REFERENCE_BLUEPRINTS[0].design));
	let activeGuidedId = $state<string | null>(null);
	let selectedNodeId = $state<string>('cp');
	let connectTargetId = $state<string>('');
	let showTable = $state(false);
	let showYaml = $state(false);
	let savedNotice = $state<string>('');

	let report = $derived(validateArchitectureDesign(design));
	let generatedYaml = $derived(exportKubernetesYaml(design));
	let selectedNode = $derived(design.nodes.find((n) => n.id === selectedNodeId) ?? design.nodes[0]);
	let activeGuided = $derived(GUIDED_PROJECTS.find((p) => p.id === activeGuidedId));

	let flowNodes = $derived<Node[]>(
		design.nodes.map((n) => ({
			id: n.id,
			type: 'archNode',
			position: { x: n.x, y: n.y },
			data: {
				label: n.label,
				kind: n.kind,
				replicas: n.replicas,
				zones: n.zones,
				selected: n.id === selectedNode?.id
			}
		}))
	);

	let flowEdges = $derived<Edge[]>(
		design.edges.map((e) => ({
			id: e.id,
			source: e.source,
			target: e.target,
			label: e.label,
			markerEnd: { type: MarkerType.ArrowClosed },
			style: 'stroke: var(--accent-primary); stroke-width: 2;'
		}))
	);

	const paletteItems: { kind: ArchNodeKind; label: string; defaults: Partial<ArchNode> }[] = [
		{ kind: 'control_plane', label: 'Control Plane', defaults: { replicas: 3, zones: 3, cpuCores: 4, memoryGi: 16 } },
		{ kind: 'worker_pool', label: 'Worker Pool', defaults: { replicas: 3, zones: 3, cpuCores: 8, memoryGi: 32 } },
		{ kind: 'ingress', label: 'Gateway Ingress', defaults: { replicas: 2, zones: 2, cpuCores: 1, memoryGi: 2 } },
		{ kind: 'network_policy', label: 'NetworkPolicy Guard', defaults: { replicas: 1, zones: 3, cpuCores: 0.1, memoryGi: 0.2 } },
		{ kind: 'workload', label: 'Workload Service', defaults: { replicas: 2, zones: 2, cpuCores: 2, memoryGi: 4, pssProfile: 'restricted', hasPdb: true } },
		{ kind: 'storage', label: 'CSI Storage', defaults: { replicas: 2, zones: 2, cpuCores: 1, memoryGi: 4 } },
		{ kind: 'observability', label: 'Prometheus + OTel', defaults: { replicas: 2, zones: 2, cpuCores: 2, memoryGi: 8 } },
		{ kind: 'kms_secrets', label: 'KMSv2 Secrets', defaults: { replicas: 2, zones: 2, cpuCores: 0.5, memoryGi: 1 } }
	];

	function loadBlueprint(id: string) {
		const bp = REFERENCE_BLUEPRINTS.find((b) => b.id === id);
		if (!bp) return;
		activeGuidedId = null;
		design = structuredClone(bp.design);
		selectedNodeId = design.nodes[0]?.id ?? '';
		savedNotice = '';
	}

	function loadGuidedProject(id: string) {
		const proj = GUIDED_PROJECTS.find((p) => p.id === id);
		if (!proj) return;
		activeGuidedId = proj.id;
		design = structuredClone(proj.starterDesign);
		selectedNodeId = design.nodes[0]?.id ?? '';
		savedNotice = '';
	}

	function addNode(item: (typeof paletteItems)[number]) {
		const id = `${item.kind.slice(0, 4)}-${Math.random().toString(36).slice(2, 6)}`;
		const newNode: ArchNode = {
			id,
			kind: item.kind,
			label: item.label,
			replicas: item.defaults.replicas ?? 1,
			zones: item.defaults.zones ?? 1,
			cpuCores: item.defaults.cpuCores ?? 1,
			memoryGi: item.defaults.memoryGi ?? 2,
			pssProfile: item.defaults.pssProfile,
			hasPdb: item.defaults.hasPdb,
			x: 80 + (design.nodes.length % 4) * 180,
			y: 60 + Math.floor(design.nodes.length / 4) * 160
		};
		design.nodes = [...design.nodes, newNode];
		selectedNodeId = id;
	}

	function removeSelectedNode() {
		if (!selectedNode) return;
		const removeId = selectedNode.id;
		design.nodes = design.nodes.filter((n) => n.id !== removeId);
		design.edges = design.edges.filter((e) => e.source !== removeId && e.target !== removeId);
		selectedNodeId = design.nodes[0]?.id ?? '';
	}

	function connectSelectedToTarget() {
		if (!selectedNode || !connectTargetId || selectedNode.id === connectTargetId) return;
		const exists = design.edges.some(
			(e) => e.source === selectedNode.id && e.target === connectTargetId
		);
		if (exists) return;
		design.edges = [
			...design.edges,
			{
				id: `e-${Date.now()}`,
				source: selectedNode.id,
				target: connectTargetId,
				label: 'Flow'
			}
		];
		connectTargetId = '';
	}

	async function handleSavePortfolio() {
		const saved = await saveDesignWithSync(design, report);
		savedNotice =
			saved.source === 'backend'
				? `Saved "${saved.design.title}" to Portfolio API & local store (Score ${saved.report.score}%).`
				: `Saved "${saved.design.title}" to local Portfolio (Score ${saved.report.score}%).`;
	}
</script>

<svelte:head>
	<title>Architecture Studio — KEA</title>
</svelte:head>

<div class="mx-auto max-w-[1700px] space-y-6">
	<header class="flex flex-wrap items-end justify-between gap-4">
		<div>
			<div class="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1 text-xs font-semibold text-[var(--accent-primary)]">
				<Compass class="h-3.5 w-3.5" aria-hidden="true" />
				<span>Interactive Kubernetes Architecture Studio</span>
			</div>
			<h1 class="mt-2 text-2xl sm:text-3xl font-bold tracking-tight">{design.title}</h1>
			<p class="mt-1 max-w-3xl text-sm text-[var(--text-secondary)]">
				Design enterprise topologies, stress-test HA quorum, NetworkPolicy, PSS, and KMS constraints in real
				time, and export restricted Kubernetes YAML manifests to your engineering portfolio.
			</p>
		</div>

		<div class="flex flex-wrap items-center gap-2">
			<button
				type="button"
				onclick={() => (showTable = !showTable)}
				aria-pressed={showTable}
				class="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs font-semibold hover:border-[var(--accent-primary)]"
			>
				<Table2 class="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
				<span>{showTable ? 'Canvas View' : 'Accessible Topology Table'}</span>
			</button>

			<button
				type="button"
				onclick={() => (showYaml = !showYaml)}
				aria-pressed={showYaml}
				class="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs font-semibold hover:border-[var(--accent-primary)]"
			>
				<Code2 class="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
				<span>{showYaml ? 'Hide YAML Bundle' : 'Export Kubernetes YAML'}</span>
			</button>

			<button
				type="button"
				onclick={handleSavePortfolio}
				class="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-4 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-primary-hover)]"
			>
				<Save class="h-4 w-4" aria-hidden="true" />
				<span>Save to Portfolio</span>
			</button>
		</div>
	</header>

	{#if savedNotice}
		<div role="status" class="rounded-xl border border-[var(--status-success)]/40 bg-[var(--status-success)]/10 px-4 py-3 text-xs font-semibold text-[var(--status-success)]">
			{savedNotice}
		</div>
	{/if}

	<!-- Blueprint & Guided Project Switcher + Component Palette -->
	<section aria-label="Architecture blueprints and component palette" class="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-4">
		<div class="grid gap-4 lg:grid-cols-3">
			<div>
				<label for="studio-blueprint-select" class="block text-xs font-semibold text-[var(--text-secondary)]">
					Reference Enterprise Blueprints
				</label>
				<select
					id="studio-blueprint-select"
					value={design.id}
					onchange={(e) => loadBlueprint(e.currentTarget.value)}
					class="mt-1.5 w-full min-h-[40px] rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-xs font-semibold text-[var(--text-primary)]"
				>
					{#each REFERENCE_BLUEPRINTS as bp}
						<option value={bp.id}>{bp.title} ({bp.industry})</option>
					{/each}
				</select>
			</div>

			<div>
				<label for="studio-project-select" class="block text-xs font-semibold text-[var(--text-secondary)]">
					Guided Architecture Challenges
				</label>
				<select
					id="studio-project-select"
					value={activeGuidedId ?? ''}
					onchange={(e) => {
						if (e.currentTarget.value) loadGuidedProject(e.currentTarget.value);
					}}
					class="mt-1.5 w-full min-h-[40px] rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-xs font-semibold text-[var(--text-primary)]"
				>
					<option value="">-- Choose Guided Challenge --</option>
					{#each GUIDED_PROJECTS as proj}
						<option value={proj.id}>{proj.title} ({proj.difficulty})</option>
					{/each}
				</select>
			</div>

			<div>
				<label for="studio-profile-select" class="block text-xs font-semibold text-[var(--text-secondary)]">
					Validation Profile
				</label>
				<select
					id="studio-profile-select"
					bind:value={design.profile}
					class="mt-1.5 w-full min-h-[40px] rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-xs font-semibold text-[var(--text-primary)]"
				>
					<option value="ha_production">Production HA Multi-AZ</option>
					<option value="regulated_pci">Regulated Zero-Trust / PCI</option>
					<option value="edge">Edge / Compact k3s</option>
					<option value="dev">Development Sandbox</option>
				</select>
			</div>
		</div>

		{#if activeGuided}
			<div class="rounded-xl border border-[var(--accent-primary)]/40 bg-[var(--accent-subtle)] p-3 text-xs">
				<p class="font-bold text-[var(--accent-primary)]">Guided Project Checklist (Target Score &ge; {activeGuided.minScore}%):</p>
				<ul class="mt-1.5 list-disc pl-5 space-y-0.5 text-[var(--text-primary)]">
					{#each activeGuided.requirements as req}
						<li>{req}</li>
					{/each}
				</ul>
			</div>
		{/if}

		<div class="flex flex-wrap items-center gap-2">
			<span class="text-xs font-semibold text-[var(--text-secondary)]">Add Block:</span>
			{#each paletteItems as item}
				<button
					type="button"
					onclick={() => addNode(item)}
					class="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
				>
					<Plus class="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
					<span>{item.label}</span>
				</button>
			{/each}
		</div>
	</section>

	<!-- Main Studio Workspace Grid -->
	<div class="grid gap-6 xl:grid-cols-12">
		<!-- Left: Canvas or Accessible Topology Table (8 cols) -->
		<div class="xl:col-span-8 space-y-4">
			{#if showTable}
				<section aria-label="Accessible topology components table" class="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 overflow-x-auto">
					<table class="w-full text-left text-xs">
						<thead>
							<tr class="border-b border-[var(--border-subtle)] text-[var(--text-secondary)]">
								<th class="py-2 pr-3">Component</th>
								<th class="py-2 pr-3">Kind</th>
								<th class="py-2 pr-3">Replicas</th>
								<th class="py-2 pr-3">Zones</th>
								<th class="py-2 pr-3">Select</th>
							</tr>
						</thead>
						<tbody class="divide-y divide-[var(--border-subtle)]">
							{#each design.nodes as node}
								<tr>
									<td class="py-2 pr-3 font-semibold text-[var(--text-primary)]">{node.label}</td>
									<td class="py-2 pr-3 font-mono text-[var(--text-secondary)]">{node.kind}</td>
									<td class="py-2 pr-3">{node.replicas}</td>
									<td class="py-2 pr-3">{node.zones}</td>
									<td class="py-2 pr-3">
										<button
											type="button"
											onclick={() => (selectedNodeId = node.id)}
											class="rounded bg-[var(--accent-subtle)] px-2.5 py-1 font-semibold text-[var(--accent-primary)]"
										>
											Inspect
										</button>
									</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</section>
			{:else}
				<div
					class="h-[460px] rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden"
					aria-label="Architecture topology graph canvas"
				>
					<SvelteFlow
						nodes={flowNodes}
						edges={flowEdges}
						{nodeTypes}
						fitView
						onnodeclick={({ node }) => {
							selectedNodeId = node.id;
						}}
					>
						<Background />
						<Controls />
					</SvelteFlow>
				</div>
			{/if}

			{#if showYaml}
				<section aria-label="Generated Kubernetes YAML manifests" class="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-3">
					<h2 class="text-sm font-bold text-[var(--text-primary)]">
						Generated Restricted Kubernetes YAML Bundle
					</h2>
					<pre class="whitespace-pre-wrap break-words rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 font-mono text-xs text-[var(--text-primary)]">{generatedYaml}</pre>
				</section>
			{/if}
		</div>

		<!-- Right: Inspector & Live Constraint Validator (4 cols) -->
		<aside class="xl:col-span-4 space-y-4">
			<!-- Live Scorecard -->
			<section aria-label="Architecture validation scorecard" class="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
				<div class="flex items-center justify-between gap-2">
					<div>
						<p class="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
							Architecture Score
						</p>
						<p class="mt-0.5 text-2xl font-bold {report.productionReady ? 'text-[var(--status-success)]' : 'text-[var(--status-warn)]'}">
							{report.score}% · {report.productionReady ? 'Production Ready' : 'Needs Hardening'}
						</p>
					</div>
					<div class="text-right text-xs text-[var(--text-secondary)] font-mono">
						<p>{report.totalCpuCores} vCPU · {report.totalMemoryGi} GiB</p>
						<p class="font-bold text-[var(--text-primary)]">~${report.estimatedMonthlyUsd}/mo</p>
					</div>
				</div>

				<ul class="space-y-2 text-xs">
					{#each report.findings as finding}
						<li class="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
							<div class="flex items-center gap-2 font-bold">
								{#if finding.severity === 'critical'}
									<XCircle class="h-4 w-4 shrink-0 text-[var(--status-error)]" aria-hidden="true" />
									<span class="text-[var(--status-error)]">{finding.title}</span>
								{:else if finding.severity === 'warning'}
									<AlertTriangle class="h-4 w-4 shrink-0 text-[var(--status-warn)]" aria-hidden="true" />
									<span class="text-[var(--status-warn)]">{finding.title}</span>
								{:else}
									<CheckCircle2 class="h-4 w-4 shrink-0 text-[var(--status-success)]" aria-hidden="true" />
									<span class="text-[var(--status-success)]">{finding.title}</span>
								{/if}
							</div>
							<p class="mt-1 text-[var(--text-secondary)]">{finding.detail}</p>
							{#if finding.remediation}
								<p class="mt-1 font-medium text-[var(--accent-primary)]">Fix: {finding.remediation}</p>
							{/if}
						</li>
					{/each}
				</ul>
			</section>

			<!-- Selected Node Inspector -->
			{#if selectedNode}
				<section aria-label="Selected component properties" class="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-3">
					<div class="flex items-center justify-between">
						<h2 class="text-sm font-bold text-[var(--text-primary)]">Inspect: {selectedNode.label}</h2>
						<button
							type="button"
							onclick={removeSelectedNode}
							aria-label={`Remove ${selectedNode.label}`}
							class="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-[var(--status-error)]/40 px-2 text-xs font-semibold text-[var(--status-error)]"
						>
							<Trash2 class="h-3.5 w-3.5" aria-hidden="true" />
							<span>Remove</span>
						</button>
					</div>

					<div class="grid grid-cols-2 gap-3 text-xs">
						<div>
							<label for="node-replicas" class="block font-semibold text-[var(--text-secondary)]">Replicas</label>
							<input
								id="node-replicas"
								type="number"
								min="1"
								max="50"
								bind:value={selectedNode.replicas}
								class="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-[var(--text-primary)]"
							/>
						</div>
						<div>
							<label for="node-zones" class="block font-semibold text-[var(--text-secondary)]">Zones (AZs)</label>
							<input
								id="node-zones"
								type="number"
								min="1"
								max="5"
								bind:value={selectedNode.zones}
								class="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-[var(--text-primary)]"
							/>
						</div>
					</div>

					{#if selectedNode.kind === 'workload'}
						<div class="grid grid-cols-2 gap-3 text-xs">
							<div>
								<label for="node-pss" class="block font-semibold text-[var(--text-secondary)]">PSS Profile</label>
								<select
									id="node-pss"
									bind:value={selectedNode.pssProfile}
									class="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-[var(--text-primary)]"
								>
									<option value="restricted">restricted</option>
									<option value="baseline">baseline</option>
									<option value="privileged">privileged</option>
								</select>
							</div>
							<div class="flex items-end pb-1">
								<label class="inline-flex items-center gap-2 font-semibold text-[var(--text-primary)]">
									<input type="checkbox" bind:checked={selectedNode.hasPdb} />
									<span>Enforce PDB</span>
								</label>
							</div>
						</div>
					{/if}

					<div class="pt-2 border-t border-[var(--border-subtle)] space-y-2 text-xs">
						<label for="connect-target" class="block font-semibold text-[var(--text-secondary)]">
							Connect Flow Edge From {selectedNode.label}
						</label>
						<div class="flex gap-2">
							<select
								id="connect-target"
								bind:value={connectTargetId}
								class="flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-[var(--text-primary)]"
							>
								<option value="">-- Target Component --</option>
								{#each design.nodes.filter((n) => n.id !== selectedNode?.id) as candidate}
									<option value={candidate.id}>{candidate.label}</option>
								{/each}
							</select>
							<button
								type="button"
								onclick={connectSelectedToTarget}
								class="rounded-lg bg-[var(--accent-primary)] px-3 py-1.5 font-semibold text-[var(--accent-fg)]"
							>
								Link
							</button>
						</div>
					</div>
				</section>
			{:else}
				<div class="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 text-xs text-[var(--text-secondary)]">
					<ShieldAlert class="h-5 w-5 text-[var(--accent-primary)]" aria-hidden="true" />
					<p class="mt-2">Add or select an architecture node to edit constraints.</p>
				</div>
			{/if}
		</aside>
	</div>
</div>
