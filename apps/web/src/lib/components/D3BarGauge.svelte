<script lang="ts">
	import { scaleLinear } from 'd3-scale';

	export interface GaugeBar {
		label: string;
		value: number;
		max: number;
		unit: string;
		status: 'healthy' | 'warning' | 'error';
	}

	let {
		title,
		bars
	}: {
		title: string;
		bars: GaugeBar[];
	} = $props();

	const fillByStatus: Record<GaugeBar['status'], string> = {
		healthy: 'var(--status-success)',
		warning: 'var(--status-warn)',
		error: 'var(--status-error)'
	};

	function pctWidth(value: number, max: number): number {
		const scale = scaleLinear().domain([0, Math.max(1, max)]).range([0, 100]).clamp(true);
		return Math.round(scale(value));
	}
</script>

<div class="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3">
	<p class="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">{title}</p>
	<div class="space-y-3">
		{#each bars as bar}
			{@const widthPct = pctWidth(bar.value, bar.max)}
			<div>
				<div class="flex items-center justify-between text-xs">
					<span class="font-medium text-[var(--text-primary)]">{bar.label}</span>
					<span class="font-mono tabular-nums text-[var(--text-secondary)]">
						{bar.value}{bar.unit} / {bar.max}{bar.unit}
					</span>
				</div>
				<svg
					class="mt-1.5 h-3 w-full rounded-full bg-[var(--bg-elevated)]"
					viewBox="0 0 100 6"
					preserveAspectRatio="none"
					role="img"
					aria-label={`${bar.label}: ${bar.value}${bar.unit} of ${bar.max}${bar.unit}`}
				>
					<rect
						x="0"
						y="0"
						width={widthPct}
						height="6"
						rx="3"
						fill={fillByStatus[bar.status]}
					/>
				</svg>
			</div>
		{/each}
	</div>
</div>
