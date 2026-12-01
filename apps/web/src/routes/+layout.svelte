<script lang="ts">
	import '../app.css';
	import { onMount } from 'svelte';
	import { themeState } from '#lib/stores/theme.svelte.ts';

	let { children } = $props();

	onMount(() => {
		themeState.init();
	});
</script>

<a class="skip-link" href="#main-content">Skip to main content</a>
{@render children()}
