<script lang="ts">
	import { Handle, Position } from '@xyflow/svelte';
	import type { SimNodeState } from '#lib/sim/types.ts';

	interface SimNodeData {
		label: string;
		role: string;
		simState: SimNodeState;
	}

	let { data }: { data: SimNodeData } = $props();

	const stateBadge: Record<SimNodeState, string> = {
		idle: 'border-[var(--border-strong)] bg-[var(--bg-elevated)]',
		active: 'border-[var(--accent-primary)] bg-[var(--accent-subtle)]',
		healthy: 'border-[var(--status-success)] bg-[var(--bg-surface)]',
		warning: 'border-[var(--status-warn)] bg-[var(--bg-surface)]',
		error: 'border-[var(--status-error)] bg-[var(--bg-surface)]'
	};

	const dotColor: Record<SimNodeState, string> = {
		idle: 'bg-[var(--border-strong)]',
		active: 'bg-[var(--accent-primary)]',
		healthy: 'bg-[var(--status-success)]',
		warning: 'bg-[var(--status-warn)]',
		error: 'bg-[var(--status-error)]'
	};
</script>

<div
	class="w-52 rounded-xl border-2 px-3.5 py-2.5 shadow-sm {stateBadge[data.simState]}"
>
	<Handle type="target" position={Position.Left} class="!bg-[var(--accent-primary)]" />
	<div class="flex items-center justify-between gap-2">
		<span class="truncate text-xs font-bold text-[var(--text-primary)]">{data.label}</span>
		<span class="h-2.5 w-2.5 shrink-0 rounded-full {dotColor[data.simState]}" aria-hidden="true"></span>
	</div>
	<p class="mt-1 text-[11px] leading-snug text-[var(--text-secondary)]">{data.role}</p>
	<Handle type="source" position={Position.Right} class="!bg-[var(--accent-primary)]" />
</div>
