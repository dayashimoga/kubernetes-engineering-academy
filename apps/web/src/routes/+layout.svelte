<script lang="ts">
	import '../app.css';
	import { onMount } from 'svelte';
	import AppShell from '#lib/components/AppShell.svelte';
	import SearchModal from '#lib/components/SearchModal.svelte';
	import { learningState } from '#lib/stores/learning.svelte.ts';
	import { themeState } from '#lib/stores/theme.svelte.ts';

	let { children } = $props();

	onMount(() => {
		themeState.init();
		learningState.init();

		const onKeyDown = (e: KeyboardEvent) => {
			if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
				e.preventDefault();
				learningState.searchOpen = !learningState.searchOpen;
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
		};

		window.addEventListener('keydown', onKeyDown);
		return () => window.removeEventListener('keydown', onKeyDown);
	});
</script>

<a class="skip-link" href="#main-content">Skip to main content</a>

<AppShell>
	{@render children()}
</AppShell>

<SearchModal />
