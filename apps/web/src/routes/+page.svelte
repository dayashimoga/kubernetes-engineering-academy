<script lang="ts">
	import { Sun, Moon, Layers } from 'lucide-svelte';
	import { themeState } from '#lib/stores/theme.svelte.ts';
</script>

<svelte:head>
	<title>Kubernetes Engineering Academy</title>
</svelte:head>

<div class="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
	<header class="border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]">
		<div class="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
			<div class="flex items-center gap-2.5">
				<Layers class="h-6 w-6 text-[var(--accent-primary)]" aria-hidden="true" />
				<span class="text-base font-semibold tracking-tight">Kubernetes Engineering Academy</span>
			</div>
			<button
				type="button"
				onclick={() => themeState.toggle()}
				aria-label="Toggle color theme"
				class="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
			>
				{#if themeState.current === 'dark'}
					<Sun class="h-4 w-4" aria-hidden="true" />
					<span>Light</span>
				{:else}
					<Moon class="h-4 w-4" aria-hidden="true" />
					<span>Dark</span>
				{/if}
			</button>
		</div>
	</header>

	<main id="main-content" class="mx-auto max-w-5xl px-4 py-12 sm:px-6">
		<p class="inline-flex items-center rounded-full bg-[var(--accent-subtle)] px-3 py-1 text-xs font-semibold text-[var(--accent-primary)]">
			Stage 2 Design System Foundation
		</p>
		<h1 class="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
			Learn visually → Understand interactively → Practice → Master Kubernetes
		</h1>
		<p class="mt-4 max-w-[68ch] text-base text-[var(--text-secondary)]">
			Design tokens, WCAG 2.2 AA contrast, zero-FOUC light/dark theming, and SvelteKit 5 + Tailwind CSS v4 pipeline verified. Adaptive shell, dashboard, global search, and flexible lesson workspace arrive in Subphases SP2–SP3.
		</p>
	</main>
</div>
