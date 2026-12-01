<script lang="ts">
	import { goto } from '$app/navigation';
	import { BookOpen, Code2, Compass, Cpu, Search, Terminal, X } from 'lucide-svelte';
	import { buildSearchCorpus, querySearchIndex, type SearchFilterKind } from '#lib/search/index.ts';
	import { learningState } from '#lib/stores/learning.svelte.ts';

	const corpus = buildSearchCorpus();

	let query = $state('');
	let activeKind = $state<SearchFilterKind>('all');
	let selectedIndex = $state(0);
	let inputEl = $state<HTMLInputElement | null>(null);

	const filters: { id: SearchFilterKind; label: string }[] = [
		{ id: 'all', label: 'All' },
		{ id: 'lesson', label: 'Lessons' },
		{ id: 'scenario', label: 'Scenarios' },
		{ id: 'studio', label: 'Studio' },
		{ id: 'diagram', label: 'Diagrams' },
		{ id: 'command', label: 'Commands' },
		{ id: 'yaml', label: 'YAML' },
		{ id: 'concept', label: 'Concepts' },
		{ id: 'track', label: 'Tracks' }
	];

	let results = $derived(querySearchIndex(corpus, query, activeKind, 15));

	$effect(() => {
		if (learningState.searchOpen) {
			selectedIndex = 0;
			queueMicrotask(() => inputEl?.focus());
		}
	});

	function close() {
		learningState.searchOpen = false;
	}

	async function openResult(href: string) {
		close();
		await goto(href);
	}

	function handleInputKeydown(e: KeyboardEvent) {
		if (e.key === 'ArrowDown') {
			e.preventDefault();
			if (results.length > 0) selectedIndex = (selectedIndex + 1) % results.length;
		} else if (e.key === 'ArrowUp') {
			e.preventDefault();
			if (results.length > 0) selectedIndex = (selectedIndex - 1 + results.length) % results.length;
		} else if (e.key === 'Enter' && results[selectedIndex]) {
			e.preventDefault();
			openResult(results[selectedIndex].doc.href);
		}
	}
</script>

{#if learningState.searchOpen}
	<div
		class="fixed inset-0 z-50 flex items-start justify-center p-4 pt-12 sm:pt-20"
		role="dialog"
		aria-modal="true"
		aria-label="Global curriculum and command search"
	>
		<button
			type="button"
			aria-label="Close search"
			onclick={close}
			class="fixed inset-0 bg-black/60 backdrop-blur-xs"
		></button>

		<div
			class="relative z-10 w-full max-w-2xl overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl"
		>
			<div class="flex items-center gap-3 border-b border-[var(--border-subtle)] px-4 py-3">
				<Search class="h-5 w-5 shrink-0 text-[var(--accent-primary)]" aria-hidden="true" />
				<input
					bind:this={inputEl}
					bind:value={query}
					onkeydown={handleInputKeydown}
					type="search"
					placeholder="Search lessons, kubectl commands, YAML, concepts, or diagrams..."
					aria-label="Search query"
					class="w-full bg-transparent text-sm sm:text-base text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none"
				/>
				<button
					type="button"
					onclick={close}
					aria-label="Close search modal"
					class="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
				>
					<X class="h-4 w-4" aria-hidden="true" />
				</button>
			</div>

			<!-- Filter Pills -->
			<div class="flex flex-wrap gap-1.5 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2">
				{#each filters as f}
					<button
						type="button"
						onclick={() => {
							activeKind = f.id;
							selectedIndex = 0;
						}}
						aria-pressed={activeKind === f.id}
						class="rounded-md px-2.5 py-1 text-xs font-semibold {activeKind === f.id
							? 'bg-[var(--accent-primary)] text-[var(--accent-fg)]'
							: 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}"
					>
						{f.label}
					</button>
				{/each}
			</div>

			<!-- Results -->
			<ul class="max-h-96 overflow-y-auto divide-y divide-[var(--border-subtle)]" role="listbox" aria-label="Search results">
				{#if results.length === 0}
					<li class="p-8 text-center text-sm text-[var(--text-secondary)]">
						No matches found for "{query}". Try terms like <code class="text-xs">CoreDNS</code>, <code class="text-xs">kubectl</code>, or <code class="text-xs">RBAC</code>.
					</li>
				{:else}
					{#each results as { doc }, idx}
						<li>
							<button
								type="button"
								onclick={() => openResult(doc.href)}
								onmouseenter={() => (selectedIndex = idx)}
								role="option"
								aria-selected={selectedIndex === idx}
								class="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors {selectedIndex === idx
									? 'bg-[var(--accent-subtle)]'
									: 'hover:bg-[var(--bg-elevated)]'}"
							>
								<div class="flex items-center gap-3 min-w-0">
									<span class="shrink-0 text-[var(--accent-primary)]" aria-hidden="true">
										{#if doc.kind === 'command'}
											<Terminal class="h-4 w-4" />
										{:else if doc.kind === 'yaml'}
											<Code2 class="h-4 w-4" />
										{:else if doc.kind === 'diagram'}
											<Cpu class="h-4 w-4" />
										{:else if doc.kind === 'track'}
											<Compass class="h-4 w-4" />
										{:else}
											<BookOpen class="h-4 w-4" />
										{/if}
									</span>
									<div class="min-w-0">
										<p class="truncate text-sm font-semibold text-[var(--text-primary)]">{doc.title}</p>
										<p class="truncate text-xs text-[var(--text-secondary)]">{doc.subtitle}</p>
									</div>
								</div>
								<span class="shrink-0 rounded bg-[var(--bg-elevated)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
									{doc.kind}
								</span>
							</button>
						</li>
					{/each}
				{/if}
			</ul>

			<div class="flex items-center justify-between border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2 text-[11px] text-[var(--text-secondary)]">
				<span>Use ↑↓ to select, Enter to open, Esc to close</span>
				<span>{results.length} results</span>
			</div>
		</div>
	</div>
{/if}
