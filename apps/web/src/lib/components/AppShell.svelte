<script lang="ts">
	import { page } from '$app/state';
	import {
		Award,
		BookOpen,
		Bot,
		Box,
		Compass,
		Cpu,
		Flame,
		GraduationCap,
		Home,
		Layers,
		Menu,
		Moon,
		Network,
		PanelLeftClose,
		PanelLeftOpen,
		Search,
		Sun,
		Target,
		Terminal,
		X
	} from 'lucide-svelte';
	import type { Snippet } from 'svelte';
	import MentorDrawer from '#lib/components/MentorDrawer.svelte';
	import { TRACKS } from '#lib/data/curriculum.ts';
	import { learningState } from '#lib/stores/learning.svelte.ts';
	import { themeState } from '#lib/stores/theme.svelte.ts';
	import type { LearningMode } from '#lib/types/learning.ts';

	let { children }: { children: Snippet } = $props();
	let mentorOpen = $state(false);

	const modes: { id: LearningMode; label: string; shortcut: string }[] = [
		{ id: 'guided', label: 'Guided', shortcut: 'Alt+1' },
		{ id: 'explore', label: 'Explore', shortcut: 'Alt+2' },
		{ id: 'challenge', label: 'Challenge', shortcut: 'Alt+3' }
	];

	let pathname = $derived(page.url.pathname);
</script>

<div class="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] pb-20 sm:pb-0">
	<!-- Top Contextual Header -->
	<header
		class="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur"
	>
		<div class="mx-auto flex h-16 max-w-[1920px] items-center justify-between gap-3 px-4 sm:px-6">
			<div class="flex items-center gap-3 min-w-0">
				<button
					type="button"
					onclick={() => (learningState.desktopSidebarOpen = !learningState.desktopSidebarOpen)}
					aria-label={learningState.desktopSidebarOpen ? 'Collapse navigation sidebar' : 'Expand navigation sidebar'}
					aria-expanded={learningState.desktopSidebarOpen}
					class="hidden lg:inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
				>
					{#if learningState.desktopSidebarOpen}
						<PanelLeftClose class="h-4 w-4" aria-hidden="true" />
					{:else}
						<PanelLeftOpen class="h-4 w-4" aria-hidden="true" />
					{/if}
				</button>

				<a
					href="/"
					class="flex items-center gap-2.5 rounded-lg px-1 py-1 text-left font-semibold tracking-tight hover:text-[var(--accent-primary)] min-w-0"
				>
					<Layers class="h-6 w-6 shrink-0 text-[var(--accent-primary)]" aria-hidden="true" />
					<span class="truncate text-sm sm:text-base">Kubernetes Engineering Academy</span>
				</a>
			</div>

			<!-- Learning Mode Switcher (Tablet+ inline, Mobile inside drawer) -->
			<div
				class="hidden md:flex items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-1"
				role="group"
				aria-label="Learning mode"
			>
				{#each modes as m}
					<button
						type="button"
						onclick={() => learningState.setMode(m.id)}
						aria-pressed={learningState.mode === m.id}
						title={`${m.label} mode (${m.shortcut})`}
						class="rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors {learningState.mode === m.id
							? 'bg-[var(--accent-primary)] text-[var(--accent-fg)]'
							: 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}"
					>
						{m.label}
					</button>
				{/each}
			</div>

			<div class="flex items-center gap-2">
				{#if learningState.isOffline || learningState.pendingSyncCount > 0}
					<div
						role="status"
						aria-live="polite"
						data-testid="sync-status-badge"
						class="hidden sm:inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-2.5 text-xs font-medium text-[var(--text-primary)]"
					>
						<span>{learningState.isOffline ? 'Offline' : 'Queued sync'}: {learningState.pendingSyncCount}</span>
					</div>
				{/if}

				<button
					type="button"
					onclick={() => (learningState.searchOpen = true)}
					title="Search (Ctrl+K)"
					class="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-secondary)] hover:border-[var(--accent-primary)] hover:text-[var(--text-primary)]"
				>
					<Search class="h-4 w-4 shrink-0" aria-hidden="true" />
					<span class="sr-only sm:not-sr-only">Search</span>
					<kbd
						class="hidden xl:inline-block rounded border border-[var(--border-strong)] bg-[var(--bg-surface)] px-1.5 py-0.5 text-[11px]"
					>
						Ctrl+K
					</kbd>
				</button>

				<button
					type="button"
					onclick={() => (mentorOpen = true)}
					aria-label="Open AI Mentor"
					class="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-sm font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
				>
					<Bot class="h-4 w-4 text-[var(--accent-primary)] shrink-0" aria-hidden="true" />
					<span class="hidden sm:inline text-xs font-semibold">AI Mentor</span>
				</button>

				<button
					type="button"
					onclick={() => themeState.toggle()}
					aria-label="Toggle color theme"
					class="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 text-sm font-medium hover:border-[var(--accent-primary)]"
				>
					{#if themeState.current === 'dark'}
						<Sun class="h-4 w-4" aria-hidden="true" />
					{:else}
						<Moon class="h-4 w-4" aria-hidden="true" />
					{/if}
				</button>

				<button
					type="button"
					onclick={() => (learningState.mobileDrawerOpen = true)}
					aria-label="Open curriculum navigation"
					aria-expanded={learningState.mobileDrawerOpen}
					class="inline-flex lg:hidden min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)]"
				>
					<Menu class="h-5 w-5" aria-hidden="true" />
				</button>
			</div>
		</div>
	</header>

	<div class="mx-auto flex max-w-[1920px]">
		<!-- Tablet Icon Rail (640px - 1023px) -->
		<aside
			aria-label="Quick navigation rail"
			class="hidden sm:flex lg:hidden w-16 shrink-0 flex-col items-center gap-3 border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] py-4"
		>
			<a
				href="/"
				aria-label="Dashboard"
				aria-current={pathname === '/' ? 'page' : undefined}
				class="flex h-11 w-11 items-center justify-center rounded-xl {pathname === '/'
					? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)]'
					: 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'}"
			>
				<Home class="h-5 w-5" aria-hidden="true" />
			</a>
			<a
				href="/tracks"
				aria-label="Curriculum Tracks"
				aria-current={pathname.startsWith('/tracks') ? 'page' : undefined}
				class="flex h-11 w-11 items-center justify-center rounded-xl {pathname.startsWith('/tracks')
					? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)]'
					: 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'}"
			>
				<Compass class="h-5 w-5" aria-hidden="true" />
			</a>
			<a
				href="/graph"
				aria-label="Knowledge Graph"
				aria-current={pathname === '/graph' ? 'page' : undefined}
				class="flex h-11 w-11 items-center justify-center rounded-xl {pathname === '/graph'
					? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)]'
					: 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'}"
			>
				<Network class="h-5 w-5" aria-hidden="true" />
			</a>
			<a
				href="/visuals"
				aria-label="Interactive Visuals"
				aria-current={pathname.startsWith('/visuals') ? 'page' : undefined}
				class="flex h-11 w-11 items-center justify-center rounded-xl {pathname.startsWith('/visuals')
					? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)]'
					: 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'}"
			>
				<Cpu class="h-5 w-5" aria-hidden="true" />
			</a>
			<a
				href="/labs"
				aria-label="Real Kubernetes Labs"
				aria-current={pathname.startsWith('/labs') ? 'page' : undefined}
				class="flex h-11 w-11 items-center justify-center rounded-xl {pathname.startsWith('/labs')
					? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)]'
					: 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'}"
			>
				<Terminal class="h-5 w-5" aria-hidden="true" />
			</a>
			<a
				href="/scenarios"
				aria-label="Incident Scenarios"
				aria-current={pathname.startsWith('/scenarios') ? 'page' : undefined}
				class="flex h-11 w-11 items-center justify-center rounded-xl {pathname.startsWith('/scenarios')
					? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)]'
					: 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'}"
			>
				<Flame class="h-5 w-5" aria-hidden="true" />
			</a>
			<a
				href="/studio"
				aria-label="Architecture Studio"
				aria-current={pathname.startsWith('/studio') ? 'page' : undefined}
				class="flex h-11 w-11 items-center justify-center rounded-xl {pathname.startsWith('/studio')
					? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)]'
					: 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'}"
			>
				<Box class="h-5 w-5" aria-hidden="true" />
			</a>
			<a
				href="/portfolio"
				aria-label="Engineering Portfolio"
				aria-current={pathname.startsWith('/portfolio') ? 'page' : undefined}
				class="flex h-11 w-11 items-center justify-center rounded-xl {pathname.startsWith('/portfolio')
					? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)]'
					: 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'}"
			>
				<Award class="h-5 w-5" aria-hidden="true" />
			</a>
			<a
				href={`/lessons/${learningState.nextLessonId}`}
				aria-label="Current Lesson"
				aria-current={pathname.startsWith('/lessons') ? 'page' : undefined}
				class="flex h-11 w-11 items-center justify-center rounded-xl {pathname.startsWith('/lessons')
					? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)]'
					: 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'}"
			>
				<BookOpen class="h-5 w-5" aria-hidden="true" />
			</a>
		</aside>

		<!-- Laptop/Desktop/Ultrawide Contextual Sidebar (>= 1024px) -->
		{#if learningState.desktopSidebarOpen}
			<aside
				aria-label="Curriculum navigation"
				class="hidden lg:block w-72 shrink-0 border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-5"
			>
				<nav class="space-y-6">
					<div class="space-y-1">
						<a
							href="/"
							aria-current={pathname === '/' ? 'page' : undefined}
							class="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium {pathname === '/'
								? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)]'
								: 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'}"
						>
							<Home class="h-4 w-4" aria-hidden="true" />
							<span>Dashboard</span>
						</a>
						<a
							href="/tracks"
							aria-current={pathname === '/tracks' ? 'page' : undefined}
							class="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium {pathname === '/tracks'
								? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)]'
								: 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'}"
						>
							<Compass class="h-4 w-4" aria-hidden="true" />
							<span>All Tracks (T0–T10)</span>
						</a>
						<a
							href="/graph"
							aria-current={pathname === '/graph' ? 'page' : undefined}
							class="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium {pathname === '/graph'
								? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)]'
								: 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'}"
						>
							<Network class="h-4 w-4" aria-hidden="true" />
							<span>Knowledge Graph</span>
						</a>
						<a
							href="/visuals"
							aria-current={pathname.startsWith('/visuals') ? 'page' : undefined}
							class="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium {pathname.startsWith('/visuals')
								? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)]'
								: 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'}"
						>
							<Cpu class="h-4 w-4" aria-hidden="true" />
							<span>Visual Simulators</span>
						</a>
						<a
							href="/labs"
							aria-current={pathname.startsWith('/labs') ? 'page' : undefined}
							class="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium {pathname.startsWith('/labs')
								? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)]'
								: 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'}"
						>
							<Terminal class="h-4 w-4" aria-hidden="true" />
							<span>Real K8s Labs</span>
						</a>
						<a
							href="/scenarios"
							aria-current={pathname.startsWith('/scenarios') ? 'page' : undefined}
							class="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium {pathname.startsWith('/scenarios')
								? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)]'
								: 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'}"
						>
							<Flame class="h-4 w-4" aria-hidden="true" />
							<span>Incident Scenarios</span>
						</a>
						<a
							href="/studio"
							aria-current={pathname.startsWith('/studio') ? 'page' : undefined}
							class="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium {pathname.startsWith('/studio')
								? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)]'
								: 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'}"
						>
							<Box class="h-4 w-4" aria-hidden="true" />
							<span>Architecture Studio</span>
						</a>
						<a
							href="/portfolio"
							aria-current={pathname.startsWith('/portfolio') ? 'page' : undefined}
							class="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium {pathname.startsWith('/portfolio')
								? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)]'
								: 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'}"
						>
							<Award class="h-4 w-4" aria-hidden="true" />
							<span>Portfolio</span>
						</a>
						<a
							href="/mentor"
							aria-current={pathname.startsWith('/mentor') ? 'page' : undefined}
							class="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium {pathname.startsWith('/mentor')
								? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)]'
								: 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'}"
						>
							<Bot class="h-4 w-4" aria-hidden="true" />
							<span>AI Mentor &amp; Gaps</span>
						</a>
						<a
							href="/certifications"
							aria-current={pathname.startsWith('/certifications') ? 'page' : undefined}
							class="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium {pathname.startsWith('/certifications')
								? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)]'
								: 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'}"
						>
							<GraduationCap class="h-4 w-4" aria-hidden="true" />
							<span>Certifications</span>
						</a>
						<a
							href={`/lessons/${learningState.nextLessonId}`}
							aria-current={pathname.startsWith('/lessons') ? 'page' : undefined}
							class="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium {pathname.startsWith('/lessons')
								? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)]'
								: 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'}"
						>
							<Target class="h-4 w-4" aria-hidden="true" />
							<span>Continue Lesson</span>
						</a>
					</div>

					<div>
						<p class="px-3 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
							Learning Tracks
						</p>
						<ul class="mt-2 space-y-1">
							{#each TRACKS as track}
								{@const prog = learningState.trackProgress(track.id)}
								{@const active = pathname === `/tracks/${track.id}`}
								<li>
									<a
										href={`/tracks/${track.id}`}
										aria-current={active ? 'page' : undefined}
										class="flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-xs font-medium {active
											? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)]'
											: 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'}"
									>
										<span class="truncate">{track.code}: {track.title}</span>
										<span class="shrink-0 tabular-nums opacity-80">{prog.completed}/{prog.total}</span>
									</a>
								</li>
							{/each}
						</ul>
					</div>
				</nav>
			</aside>
		{/if}

		<!-- Main Content Region -->
		<main id="main-content" class="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">
			{@render children()}
		</main>
	</div>

	<!-- Mobile Bottom Navigation Bar (< 640px) -->
	<nav
		aria-label="Mobile bottom navigation"
		class="fixed bottom-0 inset-x-0 z-30 flex sm:hidden items-center justify-around border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1"
	>
		<a
			href="/"
			class="flex min-h-[44px] min-w-[44px] flex-col items-center justify-center gap-0.5 text-[11px] font-medium {pathname === '/'
				? 'text-[var(--accent-primary)]'
				: 'text-[var(--text-secondary)]'}"
		>
			<Home class="h-4 w-4" aria-hidden="true" />
			<span>Home</span>
		</a>
		<a
			href="/tracks"
			class="flex min-h-[44px] min-w-[44px] flex-col items-center justify-center gap-0.5 text-[11px] font-medium {pathname.startsWith('/tracks')
				? 'text-[var(--accent-primary)]'
				: 'text-[var(--text-secondary)]'}"
		>
			<Compass class="h-4 w-4" aria-hidden="true" />
			<span>Tracks</span>
		</a>
		<a
			href={`/lessons/${learningState.nextLessonId}`}
			class="flex min-h-[44px] min-w-[44px] flex-col items-center justify-center gap-0.5 text-[11px] font-medium {pathname.startsWith('/lessons')
				? 'text-[var(--accent-primary)]'
				: 'text-[var(--text-secondary)]'}"
		>
			<BookOpen class="h-4 w-4" aria-hidden="true" />
			<span>Learn</span>
		</a>
		<button
			type="button"
			onclick={() => (learningState.searchOpen = true)}
			class="flex min-h-[44px] min-w-[44px] flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-[var(--text-secondary)]"
		>
			<Search class="h-4 w-4" aria-hidden="true" />
			<span>Search</span>
		</button>
	</nav>

	<!-- Slide-over Drawer (Mobile & Tablet) -->
	{#if learningState.mobileDrawerOpen}
		<div class="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true" aria-label="Curriculum navigation drawer">
			<button
				type="button"
				aria-label="Close navigation drawer"
				onclick={() => (learningState.mobileDrawerOpen = false)}
				class="fixed inset-0 bg-black/50"
			></button>
			<div class="relative z-10 flex w-80 max-w-[85vw] flex-col bg-[var(--bg-surface)] p-5 shadow-xl overflow-y-auto">
				<div class="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
					<span class="font-semibold">Curriculum & Mode</span>
					<button
						type="button"
						onclick={() => (learningState.mobileDrawerOpen = false)}
						aria-label="Close drawer"
						class="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg hover:bg-[var(--bg-elevated)]"
					>
						<X class="h-5 w-5" aria-hidden="true" />
					</button>
				</div>

				<div class="mt-4">
					<p class="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">Learning Mode</p>
					<div class="mt-2 grid grid-cols-3 gap-1.5">
						{#each modes as m}
							<button
								type="button"
								onclick={() => learningState.setMode(m.id)}
								aria-pressed={learningState.mode === m.id}
								class="min-h-[44px] rounded-lg px-2 text-xs font-semibold {learningState.mode === m.id
									? 'bg-[var(--accent-primary)] text-[var(--accent-fg)]'
									: 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'}"
							>
								{m.label}
							</button>
						{/each}
					</div>
				</div>

				<ul class="mt-5 space-y-1">
					<li>
						<a
							href="/graph"
							onclick={() => (learningState.mobileDrawerOpen = false)}
							class="block rounded-lg px-3 py-2.5 text-sm font-semibold text-[var(--accent-primary)] hover:bg-[var(--bg-elevated)]"
						>
							Knowledge Graph (DAG)
						</a>
					</li>
					<li>
						<a
							href="/visuals"
							onclick={() => (learningState.mobileDrawerOpen = false)}
							class="block rounded-lg px-3 py-2.5 text-sm font-semibold text-[var(--accent-primary)] hover:bg-[var(--bg-elevated)]"
						>
							Visual Simulators
						</a>
					</li>
					<li>
						<a
							href="/labs"
							onclick={() => (learningState.mobileDrawerOpen = false)}
							class="block rounded-lg px-3 py-2.5 text-sm font-semibold text-[var(--accent-primary)] hover:bg-[var(--bg-elevated)]"
						>
							Real K8s Labs
						</a>
					</li>
					<li>
						<a
							href="/scenarios"
							onclick={() => (learningState.mobileDrawerOpen = false)}
							class="block rounded-lg px-3 py-2.5 text-sm font-semibold text-[var(--accent-primary)] hover:bg-[var(--bg-elevated)]"
						>
							Incident Scenarios
						</a>
					</li>
					<li>
						<a
							href="/studio"
							onclick={() => (learningState.mobileDrawerOpen = false)}
							class="block rounded-lg px-3 py-2.5 text-sm font-semibold text-[var(--accent-primary)] hover:bg-[var(--bg-elevated)]"
						>
							Architecture Studio
						</a>
					</li>
					<li>
						<a
							href="/portfolio"
							onclick={() => (learningState.mobileDrawerOpen = false)}
							class="block rounded-lg px-3 py-2.5 text-sm font-semibold text-[var(--accent-primary)] hover:bg-[var(--bg-elevated)]"
						>
							Engineering Portfolio
						</a>
					</li>
					{#each TRACKS as track}
						<li>
							<a
								href={`/tracks/${track.id}`}
								onclick={() => (learningState.mobileDrawerOpen = false)}
								class="block rounded-lg px-3 py-2.5 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
							>
								{track.code}: {track.title}
							</a>
						</li>
					{/each}
				</ul>
			</div>
		</div>
	{/if}
	<MentorDrawer bind:open={mentorOpen} />
</div>
