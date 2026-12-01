<script lang="ts">
	import { ArrowRight, ShieldCheck, Terminal } from 'lucide-svelte';
	import LabWorkspace from '#lib/components/LabWorkspace.svelte';
	import { LESSONS } from '#lib/data/curriculum.ts';

	const allLessons = Object.values(LESSONS);
	const realLabLessons = allLessons.filter((l) => l.hasRealLab);
	let selectedLessonId = $state(realLabLessons[0]?.id ?? allLessons[0]?.id ?? 'l3-pod-lifecycle-probes');
	let selectedLesson = $derived(
		realLabLessons.find((l) => l.id === selectedLessonId) ?? realLabLessons[0] ?? allLessons[0]
	);
</script>

<svelte:head>
	<title>Real Kubernetes Labs — KEA</title>
</svelte:head>

<div class="mx-auto max-w-[1600px] space-y-6">
	<header class="flex flex-wrap items-end justify-between gap-4">
		<div>
			<div class="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1 text-xs font-semibold text-[var(--accent-primary)]">
				<Terminal class="h-3.5 w-3.5" aria-hidden="true" />
				<span>Real Execution Workspace (Podman + kind / Remote MicroVM)</span>
			</div>
			<h1 class="mt-2 text-2xl sm:text-3xl font-bold tracking-tight">Hands-On Kubernetes Lab Sandbox</h1>
			<p class="mt-1 max-w-3xl text-sm text-[var(--text-secondary)]">
				Provision ephemeral isolated clusters protected by Pod Security Admission (<code>restricted</code>),
				ResourceQuotas, 30-minute idle TTL cleanup, and a hard 30 GB Windows 11 Podman storage budget. Never
				silently falls back to simulation.
			</p>
		</div>

		<div class="flex flex-wrap items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-secondary)]">
			<ShieldCheck class="h-4 w-4 text-[var(--status-success)]" aria-hidden="true" />
			<span>{realLabLessons.length} real-lab lessons indexed</span>
		</div>
	</header>

	<!-- Real Lab Lesson Picker -->
	<section aria-label="Select lab exercise" class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
		{#each realLabLessons.slice(0, 8) as lesson}
			{@const active = selectedLesson?.id === lesson.id}
			<button
				type="button"
				onclick={() => (selectedLessonId = lesson.id)}
				aria-pressed={active}
				class="flex flex-col justify-between rounded-xl border p-3.5 text-left transition-colors {active
					? 'border-[var(--accent-primary)] bg-[var(--accent-subtle)]'
					: 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--accent-primary)]'}"
			>
				<div>
					<p class="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
						{lesson.certDomains.join(' • ')}
					</p>
					<h2 class="mt-1 text-sm font-bold text-[var(--text-primary)]">{lesson.title}</h2>
				</div>
				<div class="mt-3 flex items-center justify-between text-xs text-[var(--accent-primary)] font-semibold">
					<span>{active ? 'Loaded in Workspace' : 'Load Lab'}</span>
					<ArrowRight class="h-3.5 w-3.5" aria-hidden="true" />
				</div>
			</button>
		{/each}
	</section>

	{#if selectedLesson}
		<LabWorkspace
			labId={selectedLesson.id}
			initialYaml={selectedLesson.yamlSnippet.code}
			filename={selectedLesson.yamlSnippet.filename}
			hasRealLab={selectedLesson.hasRealLab}
		/>
	{/if}
</div>
