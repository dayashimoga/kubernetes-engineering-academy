import { describe, expect, it } from 'vitest';
import { buildSearchCorpus, querySearchIndex } from './index';

describe('Global search index', () => {
	const corpus = buildSearchCorpus();

	it('indexes tracks, lessons, concepts, commands, yaml, and diagrams', () => {
		const kinds = new Set(corpus.map((d) => d.kind));
		expect(kinds.has('track')).toBe(true);
		expect(kinds.has('lesson')).toBe(true);
		expect(kinds.has('concept')).toBe(true);
		expect(kinds.has('command')).toBe(true);
		expect(kinds.has('yaml')).toBe(true);
		expect(kinds.has('diagram')).toBe(true);
	});

	it('ranks exact and title matches above keyword matches and supports kind filters', () => {
		const podResults = querySearchIndex(corpus, 'CoreDNS');
		expect(podResults.length).toBeGreaterThan(0);
		expect(podResults[0].doc.title.toLowerCase()).toContain('coredns');

		const cmdOnly = querySearchIndex(corpus, 'kubectl', 'command');
		expect(cmdOnly.length).toBeGreaterThan(0);
		expect(cmdOnly.every((r) => r.doc.kind === 'command')).toBe(true);
	});

	it('executes indexed queries well under the 300ms performance budget', () => {
		const largeCorpus = Array.from({ length: 1200 }, (_, i) => ({
			...corpus[i % corpus.length],
			id: `synthetic:${i}`
		}));
		const start = performance.now();
		const res = querySearchIndex(largeCorpus, 'readinessProbe kubectl');
		const elapsed = performance.now() - start;

		expect(elapsed).toBeLessThan(300);
		expect(Array.isArray(res)).toBe(true);
	});
});
