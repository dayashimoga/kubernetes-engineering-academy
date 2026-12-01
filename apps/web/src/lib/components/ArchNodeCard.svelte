<script lang="ts">
	import { Handle, Position } from '@xyflow/svelte';
	import type { ArchNodeKind } from '@kea/contracts';

	interface ArchNodeData {
		label: string;
		kind: ArchNodeKind;
		replicas: number;
		zones: number;
		selected?: boolean;
	}

	let { data }: { data: ArchNodeData } = $props();

	const kindTag: Record<ArchNodeKind, string> = {
		control_plane: 'Control Plane',
		worker_pool: 'Worker Pool',
		ingress: 'Ingress / GW',
		workload: 'Workload',
		network_policy: 'NetPolicy',
		storage: 'CSI Storage',
		observability: 'OTel / Prom',
		kms_secrets: 'KMSv2'
	};
</script>

<div
	class="min-w-[175px] rounded-xl border px-3 py-2.5 shadow-sm transition-colors {data.selected
		? 'border-[var(--accent-primary)] bg-[var(--accent-subtle)]'
		: 'border-[var(--border-strong)] bg-[var(--bg-surface)]'}"
>
	<Handle type="target" position={Position.Left} />
	<div class="flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-wider text-[var(--accent-primary)]">
		<span>{kindTag[data.kind]}</span>
		<span class="text-[var(--text-secondary)]">{data.replicas}x · {data.zones}AZ</span>
	</div>
	<div class="mt-1 text-xs font-bold text-[var(--text-primary)]">{data.label}</div>
	<Handle type="source" position={Position.Right} />
</div>
