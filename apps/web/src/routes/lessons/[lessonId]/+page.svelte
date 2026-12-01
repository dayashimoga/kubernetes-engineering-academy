<script lang="ts">
	import { page } from '$app/state';
	import {
		AlertTriangle,
		ArrowLeft,
		ArrowRight,
		BookOpen,
		Check,
		CheckCircle2,
		Columns2,
		Copy,
		Cpu,
		ExternalLink,
		HelpCircle,
		Terminal
	} from 'lucide-svelte';
	import InteractiveDiagram from '#lib/components/InteractiveDiagram.svelte';
	import KnowledgeCheck from '#lib/components/KnowledgeCheck.svelte';
	import { LESSONS } from '#lib/data/curriculum.ts';
	import { SIMULATORS } from '#lib/sim/engines.ts';
	import { getUnmetPrerequisites, learningState } from '#lib/stores/learning.svelte.ts';
	import type { LearningMode, WorkspaceLayout } from '#lib/types/learning.ts';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	let showHint = $state(false);
	let copied = $state(false);
	let yamlHighlight = $state<string | undefined>(undefined);

	const layouts: { id: WorkspaceLayout; label: string; icon: 'book' | 'cpu' | 'split' | 'lab' }[] = [
		{ id: 'narrative', label: 'Narrative', icon: 'book' },
		{ id: 'diagram', label: 'Diagram', icon: 'cpu' },
		{ id: 'split', label: 'Split View', icon: 'split' },
		{ id: 'lab', label: 'Lab & YAML', icon: 'lab' }
	];

	const modes: { id: LearningMode; label: string }[] = [
		{ id: 'guided', label: 'Guided' },
		{ id: 'explore', label: 'Explore' },
		{ id: 'challenge', label: 'Challenge' }
	];

	$effect(() => {
		const requestedLayout = page.url.searchParams.get('layout');
		if (
			requestedLayout === 'narrative' ||
			requestedLayout === 'diagram' ||
			requestedLayout === 'split' ||
			requestedLayout === 'lab'
		) {
			learningState.setLayout(requestedLayout);
		}
		showHint = false;
	});

	let completed = $derived(learningState.isCompleted(data.lesson.id));
	let pairedSim = $derived(SIMULATORS.find((s) => s.lessonId === data.lesson.id));
	let activeModeGuide = $derived(data.lesson.modes[learningState.mode]);
	let unmetPrereqs = $derived(getUnmetPrerequisites(data.lesson.id, learningState.completedIds));

	let trackLessons = $derived(data.track?.lessonIds ?? []);
	let currentIdx = $derived(trackLessons.indexOf(data.lesson.id));
	let prevLesson = $derived(currentIdx > 0 ? LESSONS[trackLessons[currentIdx - 1]] : undefined);
	let nextLesson = $derived(
		currentIdx >= 0 && currentIdx < trackLessons.length - 1
			? LESSONS[trackLessons[currentIdx + 1]]
			: undefined
	);

	async function copyYaml() {
		try {
			await navigator.clipboard.writeText(data.lesson.yamlSnippet.code);
			copied = true;
			window.setTimeout(() => (copied = false), 1500);
		} catch {
			// Clipboard API may be blocked in non-HTTPS test contexts
		}
	}
</script>

<svelte:head>
	<title>{data.lesson.title} — KEA</title>
</svelte:head>

<div class="mx-auto max-w-[1600px] space-y-6">
	<!-- Top Lesson Header + Mode / Layout Switchers -->
	<div class="flex flex-wrap items-center justify-between gap-3">
		{#if data.track}
			<a
				href={`/tracks/${data.track.id}`}
				class="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--accent-primary)]"
			>
				<ArrowLeft class="h-4 w-4" aria-hidden="true" />
				<span>{data.track.code}: {data.track.title}</span>
			</a>
		{/if}

		<!-- Flexible Layout Switcher -->
		<div
			class="flex flex-wrap items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1"
			role="group"
			aria-label="Lesson workspace layout"
		>
			{#each layouts as l}
				<button
					type="button"
					onclick={() => learningState.setLayout(l.id)}
					aria-pressed={learningState.layout === l.id}
					class="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors {learningState.layout === l.id
						? 'bg-[var(--accent-primary)] text-[var(--accent-fg)]'
						: 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}"
				>
					{#if l.icon === 'book'}
						<BookOpen class="h-3.5 w-3.5" aria-hidden="true" />
					{:else if l.icon === 'cpu'}
						<Cpu class="h-3.5 w-3.5" aria-hidden="true" />
					{:else if l.icon === 'split'}
						<Columns2 class="h-3.5 w-3.5" aria-hidden="true" />
					{:else}
						<Terminal class="h-3.5 w-3.5" aria-hidden="true" />
					{/if}
					<span>{l.label}</span>
				</button>
			{/each}
		</div>
	</div>

	<!-- Lesson Title Banner -->
	<header class="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
		<div class="flex flex-wrap items-start justify-between gap-4">
			<div class="max-w-[68ch]">
				<div class="flex flex-wrap items-center gap-2 text-xs">
					<span class="font-mono font-semibold text-[var(--accent-primary)]">
						K8s {data.lesson.kubernetesVersion} · {data.lesson.estimatedMinutes} min
					</span>
					{#each data.lesson.certDomains as cert}
						<span class="rounded bg-[var(--bg-elevated)] px-2 py-0.5 font-medium text-[var(--text-secondary)]">
							{cert}
						</span>
					{/each}
				</div>
				<h1 class="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">{data.lesson.title}</h1>
				<p class="mt-2 text-sm sm:text-base text-[var(--text-secondary)]">{data.lesson.subtitle}</p>
			</div>

			<div class="flex flex-wrap items-center gap-2">
				<div
					class="flex items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-1"
					role="group"
					aria-label="Lesson learning mode"
				>
					{#each modes as m}
						<button
							type="button"
							onclick={() => learningState.setMode(m.id)}
							aria-pressed={learningState.mode === m.id}
							class="rounded-lg px-2.5 py-1.5 text-xs font-semibold {learningState.mode === m.id
								? 'bg-[var(--accent-primary)] text-[var(--accent-fg)]'
								: 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}"
						>
							{m.label}
						</button>
					{/each}
				</div>

				<button
					type="button"
					onclick={() => learningState.toggleCompleted(data.lesson.id)}
					aria-pressed={completed}
					class="inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold {completed
						? 'bg-[var(--status-success)] text-[var(--status-success-fg)]'
						: 'border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:border-[var(--accent-primary)]'}"
				>
					<CheckCircle2 class="h-4 w-4" aria-hidden="true" />
					<span>{completed ? 'Completed' : 'Mark Completed'}</span>
				</button>
			</div>
		</div>

		{#if unmetPrereqs.length > 0 && learningState.mode === 'guided'}
			<div class="mt-4 flex flex-wrap items-center gap-2 rounded-xl border border-[var(--status-warn)]/40 bg-[var(--bg-elevated)] px-4 py-2.5 text-xs">
				<AlertTriangle class="h-4 w-4 shrink-0 text-[var(--status-warn)]" aria-hidden="true" />
				<span>Recommended prerequisite before this lesson:</span>
				{#each unmetPrereqs as pid}
					{#if LESSONS[pid]}
						<a href={`/lessons/${pid}`} class="font-semibold text-[var(--accent-primary)] hover:underline">
							{LESSONS[pid].title}
						</a>
					{/if}
				{/each}
			</div>
		{/if}
	</header>

	<!-- Flexible Workspace Grid -->
	<div
		class="grid gap-6 {learningState.layout === 'split' || learningState.layout === 'lab'
			? 'xl:grid-cols-2'
			: 'grid-cols-1'}"
	>
		<!-- Left / Narrative + Mode Guidance Pane -->
		{#if learningState.layout !== 'diagram'}
			<div class="space-y-6">
				<section class="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-5">
					{#each data.lesson.narrativeBlocks as block}
						<div class="max-w-[68ch]">
							<h2 class="text-lg font-semibold">{block.heading}</h2>
							<p class="mt-1.5 text-sm sm:text-base text-[var(--text-secondary)]">{block.body}</p>
						</div>
					{/each}

					<!-- Mode-Specific Guidance -->
					<div class="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4">
						<p class="text-xs font-semibold uppercase tracking-wider text-[var(--accent-primary)]">
							{learningState.mode} Mode Objective
						</p>
						<p class="mt-1 text-sm text-[var(--text-primary)]">{activeModeGuide.summary}</p>
						<ul class="mt-3 list-disc space-y-1 pl-5 text-xs sm:text-sm text-[var(--text-secondary)]">
							{#each activeModeGuide.steps as step}
								<li>{step}</li>
							{/each}
						</ul>

						{#if activeModeGuide.hints.length > 0}
							<div class="mt-3">
								<button
									type="button"
									onclick={() => (showHint = !showHint)}
									aria-expanded={showHint}
									class="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-primary)] hover:underline"
								>
									<HelpCircle class="h-3.5 w-3.5" aria-hidden="true" />
									<span>{showHint ? 'Hide Hint' : 'Reveal Hint'}</span>
								</button>
								{#if showHint}
									<p class="mt-2 rounded-lg bg-[var(--bg-surface)] p-3 text-xs text-[var(--text-secondary)] border border-[var(--border-subtle)]">
										{activeModeGuide.hints[0]}
									</p>
								{/if}
							</div>
						{/if}
					</div>
				</section>

				{#if data.lesson.checks && data.lesson.checks.length > 0}
					<KnowledgeCheck checks={data.lesson.checks} />
				{/if}
			</div>
		{/if}

		<!-- Right / Diagram & Lab-YAML Pane -->
		{#if learningState.layout !== 'narrative'}
			<div class="space-y-6">
				{#if learningState.layout === 'diagram' || learningState.layout === 'split'}
					<InteractiveDiagram
						diagram={data.lesson.diagram}
						onYamlHighlight={(field) => (yamlHighlight = field)}
					/>
					{#if pairedSim}
						<div class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3">
							<div class="text-xs">
								<span class="font-semibold text-[var(--text-primary)]">Full Parameter Simulator Available:</span>
								<span class="text-[var(--text-secondary)]"> {pairedSim.title}</span>
							</div>
							<a
								href={`/visuals/${pairedSim.id}`}
								class="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-primary-hover)]"
							>
								<span>Launch Simulator</span>
								<ArrowRight class="h-3.5 w-3.5" aria-hidden="true" />
							</a>
						</div>
					{/if}
				{/if}

				{#if learningState.layout === 'lab' || learningState.layout === 'split'}
					<section
						aria-label="Manifest and command workspace"
						class="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5"
					>
						<div class="flex items-center justify-between gap-2">
							<div>
								<span class="font-mono text-xs font-semibold text-[var(--accent-primary)]">
									{data.lesson.yamlSnippet.filename}
								</span>
								{#if yamlHighlight}
									<span class="ml-2 rounded bg-[var(--accent-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--accent-primary)]">
										Focus: {yamlHighlight}
									</span>
								{/if}
							</div>
							<button
								type="button"
								onclick={copyYaml}
								aria-label="Copy YAML manifest"
								class="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-xs font-semibold hover:border-[var(--accent-primary)]"
							>
								{#if copied}
									<Check class="h-3.5 w-3.5 text-[var(--status-success)]" aria-hidden="true" />
									<span>Copied</span>
								{:else}
									<Copy class="h-3.5 w-3.5" aria-hidden="true" />
									<span>Copy YAML</span>
								{/if}
							</button>
						</div>

						<pre class="mt-3 overflow-x-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 text-xs sm:text-sm text-[var(--text-primary)]"><code>{data.lesson.yamlSnippet.code}</code></pre>

						<div class="mt-4">
							<p class="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
								Key Diagnostic & CLI Commands
							</p>
							<ul class="mt-2 space-y-1.5">
								{#each data.lesson.commands as cmd}
									<li class="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 font-mono text-xs text-[var(--text-primary)]">
										$ {cmd}
									</li>
								{/each}
							</ul>
						</div>

						{#if learningState.layout === 'lab'}
							<div class="mt-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 text-xs text-[var(--text-secondary)]">
								<p class="font-semibold text-[var(--text-primary)]">
									{data.lesson.hasRealLab
										? 'Real Kubernetes Lab Runtime (Stage 5 Integration)'
										: 'Conceptual & Visual Lesson (No Ephemeral Cluster Required)'}
								</p>
								<p class="mt-1">
									{data.lesson.hasRealLab
										? 'Live Podman + kind cluster provisioning and xterm.js PTY attach arrive in Stage 5. KEA never simulates fake kubectl responses in place of real execution.'
										: 'Use the interactive simulation diagram and YAML manifest above to master this concept offline.'}
								</p>
							</div>
						{/if}
					</section>
				{/if}
			</div>
		{/if}
	</div>

	<!-- Official Refs & Sequential Lesson Navigation -->
	<footer class="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
		<div class="flex flex-wrap items-center gap-3 text-xs">
			<span class="font-semibold text-[var(--text-secondary)]">Official References:</span>
			{#each data.lesson.officialRefs as ref}
				<a
					href={ref.url}
					target="_blank"
					rel="noopener noreferrer"
					class="inline-flex items-center gap-1 font-medium text-[var(--accent-primary)] hover:underline"
				>
					<span>{ref.label}</span>
					<ExternalLink class="h-3 w-3" aria-hidden="true" />
				</a>
			{/each}
		</div>

		<div class="flex items-center gap-2">
			{#if prevLesson}
				<a
					href={`/lessons/${prevLesson.id}`}
					class="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-xs font-semibold hover:border-[var(--accent-primary)]"
				>
					<ArrowLeft class="h-3.5 w-3.5" aria-hidden="true" />
					<span>Previous</span>
				</a>
			{/if}
			{#if nextLesson}
				<a
					href={`/lessons/${nextLesson.id}`}
					class="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3.5 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-primary-hover)]"
				>
					<span>Next: {nextLesson.title}</span>
					<ArrowRight class="h-3.5 w-3.5" aria-hidden="true" />
				</a>
			{/if}
		</div>
	</footer>
</div>
