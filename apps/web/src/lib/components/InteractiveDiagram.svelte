<script lang="ts">
	import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw, Table2 } from 'lucide-svelte';
	import type { LessonContent } from '#lib/types/learning.ts';

	let {
		diagram,
		onYamlHighlight
	}: {
		diagram: LessonContent['diagram'];
		onYamlHighlight?: (field: string | undefined) => void;
	} = $props();

	let stepIndex = $state(0);
	let playing = $state(false);
	let showAccessibleTable = $state(false);

	let currentStep = $derived(diagram.steps[stepIndex] ?? diagram.steps[0]);

	$effect(() => {
		// Reset index cleanly when switching between lessons
		diagram.title;
		stepIndex = 0;
		playing = false;
	});

	$effect(() => {
		onYamlHighlight?.(currentStep?.yamlHighlight);
	});

	$effect(() => {
		if (!playing) return;
		const timer = window.setInterval(() => {
			if (stepIndex < diagram.steps.length - 1) {
				stepIndex += 1;
			} else {
				playing = false;
			}
		}, 1800);
		return () => window.clearInterval(timer);
	});

	function prevStep() {
		playing = false;
		stepIndex = Math.max(0, stepIndex - 1);
	}

	function nextStep() {
		playing = false;
		stepIndex = Math.min(diagram.steps.length - 1, stepIndex + 1);
	}

	function reset() {
		playing = false;
		stepIndex = 0;
	}

	function handleKeydown(e: KeyboardEvent) {
		if (e.key === 'ArrowRight') {
			e.preventDefault();
			nextStep();
		} else if (e.key === 'ArrowLeft') {
			e.preventDefault();
			prevStep();
		} else if (e.key === ' ') {
			e.preventDefault();
			playing = !playing;
		}
	}
</script>

<section
	aria-label={diagram.title}
	class="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5"
>
	<div class="flex flex-wrap items-start justify-between gap-3">
		<div>
			<div class="flex flex-wrap items-center gap-2">
				<span
					class="inline-flex items-center rounded-full bg-[var(--status-sim-bg)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--status-sim)]"
				>
					Interactive Simulation
				</span>
				<span class="text-xs tabular-nums text-[var(--text-secondary)]">
					Step {stepIndex + 1} / {diagram.steps.length}
				</span>
			</div>
			<h2 class="mt-2 text-lg font-semibold">{diagram.title}</h2>
			<p class="mt-1 text-xs sm:text-sm text-[var(--text-secondary)]">{diagram.description}</p>
		</div>

		<button
			type="button"
			onclick={() => (showAccessibleTable = !showAccessibleTable)}
			aria-pressed={showAccessibleTable}
			class="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-xs font-semibold hover:border-[var(--accent-primary)]"
		>
			<Table2 class="h-3.5 w-3.5" aria-hidden="true" />
			<span>{showAccessibleTable ? 'Visual Graph' : 'State Table'}</span>
		</button>
	</div>

	{#if showAccessibleTable}
		<div class="mt-4 overflow-x-auto rounded-xl border border-[var(--border-subtle)]">
			<table class="w-full text-left text-xs sm:text-sm">
				<thead class="bg-[var(--bg-elevated)] text-[var(--text-secondary)]">
					<tr>
						<th class="px-3 py-2 font-semibold">Step</th>
						<th class="px-3 py-2 font-semibold">Active Components</th>
						<th class="px-3 py-2 font-semibold">Transition Description</th>
					</tr>
				</thead>
				<tbody class="divide-y divide-[var(--border-subtle)]">
					{#each diagram.steps as step, idx}
						<tr class={idx === stepIndex ? 'bg-[var(--accent-subtle)]' : ''}>
							<td class="px-3 py-2 font-medium">{step.title}</td>
							<td class="px-3 py-2 font-mono text-xs">{step.activeNodes.join(', ')}</td>
							<td class="px-3 py-2 text-[var(--text-secondary)]">{step.caption}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{:else}
		<!-- Interactive Node Flow -->
		<div class="mt-5 grid gap-3 sm:grid-cols-3">
			{#each diagram.nodes as node}
				{@const active = currentStep?.activeNodes.includes(node.id)}
				<div
					class="rounded-xl border p-4 transition-all duration-200 {active
						? 'border-[var(--accent-primary)] bg-[var(--accent-subtle)] shadow-sm'
						: 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] opacity-75'}"
				>
					<div class="flex items-center justify-between gap-2">
						<span class="text-sm font-semibold text-[var(--text-primary)]">{node.label}</span>
						<span
							class="h-2.5 w-2.5 rounded-full {active
								? 'bg-[var(--accent-primary)]'
								: 'bg-[var(--border-strong)]'}"
							aria-hidden="true"
						></span>
					</div>
					<p class="mt-1 text-xs text-[var(--text-secondary)]">{node.role}</p>
				</div>
			{/each}
		</div>
	{/if}

	<!-- Live Narration Banner -->
	{#if currentStep}
		<div
			aria-live="polite"
			class="mt-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5"
		>
			<p class="text-sm font-semibold text-[var(--text-primary)]">{currentStep.title}</p>
			<p class="mt-1 text-xs sm:text-sm text-[var(--text-secondary)]">{currentStep.caption}</p>
		</div>
	{/if}

	<!-- Playback Controls -->
	<div class="mt-4 flex flex-wrap items-center justify-between gap-2">
		<div
			role="toolbar"
			aria-label="Simulation playback controls"
			tabindex="0"
			onkeydown={handleKeydown}
			class="flex items-center gap-2 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
		>
			<button
				type="button"
				onclick={prevStep}
				disabled={stepIndex === 0}
				aria-label="Previous simulation step"
				class="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 disabled:opacity-40"
			>
				<ChevronLeft class="h-4 w-4" aria-hidden="true" />
			</button>
			<button
				type="button"
				onclick={() => (playing = !playing)}
				aria-label={playing ? 'Pause simulation' : 'Play simulation'}
				class="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3.5 text-xs font-semibold text-[#090D16]"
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
				onclick={nextStep}
				disabled={stepIndex >= diagram.steps.length - 1}
				aria-label="Next simulation step"
				class="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 disabled:opacity-40"
			>
				<ChevronRight class="h-4 w-4" aria-hidden="true" />
			</button>
			<button
				type="button"
				onclick={reset}
				aria-label="Reset simulation"
				class="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5"
			>
				<RotateCcw class="h-4 w-4" aria-hidden="true" />
			</button>
		</div>
		<p class="text-[11px] text-[var(--text-secondary)]">Keys: ← / → step, Space play/pause</p>
	</div>
</section>
