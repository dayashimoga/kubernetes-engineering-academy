<script lang="ts">
	import { onDestroy, onMount } from 'svelte';

	let {
		value = $bindable(''),
		label = 'Kubernetes YAML manifest editor',
		readonly = false
	}: {
		value: string;
		label?: string;
		readonly?: boolean;
	} = $props();

	let hostEl: HTMLDivElement | undefined = $state();
	let editorReady = $state(false);
	let view: import('@codemirror/view').EditorView | undefined;
	let applyingExternal = false;

	onMount(async () => {
		if (!hostEl) return;
		const [{ EditorView, keymap, lineNumbers }, { EditorState }, { defaultKeymap, history, historyKeymap }, { yaml }] =
			await Promise.all([
				import('@codemirror/view'),
				import('@codemirror/state'),
				import('@codemirror/commands'),
				import('@codemirror/lang-yaml')
			]);

		if (!hostEl) return;

		const theme = EditorView.theme({
			'&': {
				backgroundColor: 'var(--bg-canvas)',
				color: 'var(--text-primary)',
				fontSize: '0.8125rem',
				fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
				borderRadius: '0.75rem'
			},
			'.cm-content': {
				padding: '0.75rem 0',
				minHeight: '14rem'
			},
			'.cm-gutters': {
				backgroundColor: 'var(--bg-surface)',
				color: 'var(--text-muted)',
				borderRight: '1px solid var(--border-subtle)'
			},
			'&.cm-focused': {
				outline: '2px solid var(--accent-primary)',
				outlineOffset: '1px'
			}
		});

		const state = EditorState.create({
			doc: value,
			extensions: [
				lineNumbers(),
				history(),
				keymap.of([...defaultKeymap, ...historyKeymap]),
				yaml(),
				theme,
				EditorView.contentAttributes.of({ 'aria-label': label }),
				EditorState.readOnly.of(readonly),
				EditorView.updateListener.of((update) => {
					if (update.docChanged && !applyingExternal) {
						value = update.state.doc.toString();
					}
				})
			]
		});

		view = new EditorView({ state, parent: hostEl });
		editorReady = true;
	});

	$effect(() => {
		if (view && view.state.doc.toString() !== value) {
			applyingExternal = true;
			view.dispatch({
				changes: { from: 0, to: view.state.doc.length, insert: value }
			});
			applyingExternal = false;
		}
	});

	onDestroy(() => {
		view?.destroy();
		view = undefined;
	});
</script>

<div class="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] overflow-hidden">
	<div bind:this={hostEl} data-testid="codemirror-host" class:hidden={!editorReady}></div>
	{#if !editorReady}
		<textarea
			aria-label={label}
			bind:value
			{readonly}
			rows="10"
			class="w-full resize-y bg-[var(--bg-canvas)] p-3 font-mono text-xs text-[var(--text-primary)] focus:outline-none"
		></textarea>
	{/if}
</div>
