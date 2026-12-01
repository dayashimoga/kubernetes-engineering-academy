<script lang="ts">
	import '../app.css';
	import { afterNavigate, beforeNavigate } from '$app/navigation';
	import { onMount } from 'svelte';
	import AppShell from '#lib/components/AppShell.svelte';
	import SearchModal from '#lib/components/SearchModal.svelte';
	import { learningState } from '#lib/stores/learning.svelte.ts';
	import { themeState } from '#lib/stores/theme.svelte.ts';

	let { children } = $props();
	let navStart = 0;

	beforeNavigate(() => {
		navStart = performance.now();
	});

	afterNavigate(() => {
		if (navStart > 0 && typeof window !== 'undefined') {
			(window as Window & { __keaLastNavMs?: number }).__keaLastNavMs = performance.now() - navStart;
			navStart = 0;
		}
	});

	onMount(() => {
		themeState.init();
		learningState.init();
		document.documentElement.dataset.keaReady = 'true';
	});

	function onKeyDown(e: KeyboardEvent) {
		const target = e.target as HTMLElement | null;
		const isEditable =
			target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA' || target?.isContentEditable;

		if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
			e.preventDefault();
			learningState.searchOpen = !learningState.searchOpen;
			return;
		}
		if (!isEditable && e.key === '/' && !learningState.searchOpen) {
			e.preventDefault();
			learningState.searchOpen = true;
			return;
		}
		if (e.key === 'Escape') {
			learningState.mobileDrawerOpen = false;
			learningState.searchOpen = false;
			return;
		}
		if (e.altKey && e.key === '1') {
			e.preventDefault();
			learningState.setMode('guided');
		} else if (e.altKey && e.key === '2') {
			e.preventDefault();
			learningState.setMode('explore');
		} else if (e.altKey && e.key === '3') {
			e.preventDefault();
			learningState.setMode('challenge');
		}
	}
</script>

<svelte:window onkeydown={onKeyDown} />

<a class="skip-link" href="#main-content">Skip to main content</a>

<AppShell>
	{@render children()}
</AppShell>

<SearchModal />
