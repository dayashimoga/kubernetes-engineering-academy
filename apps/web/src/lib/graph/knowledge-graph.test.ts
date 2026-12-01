import { describe, expect, it } from 'vitest';
import { TRACKS } from '#lib/data/curriculum.ts';
import {
	buildTrackGraph,
	getDownstreamIds,
	getUpstreamIds,
	matchesCertFilter
} from './knowledge-graph';

describe('Knowledge Graph DAG solver', () => {
	const graph = buildTrackGraph(TRACKS);

	it('places every track strictly after all of its prerequisite layers', () => {
		const byId = new Map(graph.nodes.map((n) => [n.id, n]));
		expect(graph.nodes).toHaveLength(TRACKS.length);
		for (const edge of graph.edges) {
			const fromNode = byId.get(edge.from)!;
			const toNode = byId.get(edge.to)!;
			expect(fromNode.layer).toBeLessThan(toNode.layer);
		}
	});

	it('computes transitive upstream prerequisites and downstream unlocks', () => {
		const upstream = getUpstreamIds('t4-networking-dns', graph.edges);
		expect(upstream.has('t0-linux-networking')).toBe(true);
		expect(upstream.has('t3-pods-workloads')).toBe(true);

		const downstream = getDownstreamIds('t0-linux-networking', graph.edges);
		expect(downstream.has('t1-containers-oci')).toBe(true);
		expect(downstream.has('t10-multicluster-internals')).toBe(true);
	});

	it('filters nodes accurately by CNCF certification domain', () => {
		const cksNodes = graph.nodes.filter((n) => matchesCertFilter(n, 'CKS'));
		expect(cksNodes.length).toBeGreaterThanOrEqual(4);
		expect(cksNodes.every((n) => n.certDomains.includes('CKS'))).toBe(true);
	});
});
