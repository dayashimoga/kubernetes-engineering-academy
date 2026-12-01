import type { CertCode, Track } from '#lib/types/learning.ts';

export interface GraphNode {
	id: string;
	code: string;
	title: string;
	level: string;
	certDomains: CertCode[];
	prerequisites: string[];
	layer: number;
	row: number;
	href: string;
}

export interface GraphEdge {
	from: string;
	to: string;
}

export interface LayeredGraph {
	nodes: GraphNode[];
	edges: GraphEdge[];
	maxLayer: number;
	maxRows: number;
}

/**
 * Computes deterministic topological layers (longest-path depth from roots)
 * for an acyclic curriculum Track graph.
 */
export function buildTrackGraph(tracks: Track[]): LayeredGraph {
	const trackMap = new Map(tracks.map((t) => [t.id, t]));
	const layerCache = new Map<string, number>();

	function computeLayer(id: string, stack = new Set<string>()): number {
		const cached = layerCache.get(id);
		if (cached !== undefined) return cached;
		if (stack.has(id)) return 0;

		stack.add(id);
		const track = trackMap.get(id);
		let depth = 0;
		for (const pre of track?.prerequisites ?? []) {
			if (trackMap.has(pre)) {
				depth = Math.max(depth, computeLayer(pre, stack) + 1);
			}
		}
		stack.delete(id);
		layerCache.set(id, depth);
		return depth;
	}

	const byLayer = new Map<number, Track[]>();
	let maxLayer = 0;
	for (const track of tracks) {
		const layer = computeLayer(track.id);
		maxLayer = Math.max(maxLayer, layer);
		const list = byLayer.get(layer) ?? [];
		list.push(track);
		byLayer.set(layer, list);
	}

	const nodes: GraphNode[] = [];
	const edges: GraphEdge[] = [];
	let maxRows = 0;

	for (let layer = 0; layer <= maxLayer; layer++) {
		const group = byLayer.get(layer) ?? [];
		maxRows = Math.max(maxRows, group.length);
		group.forEach((track, row) => {
			nodes.push({
				id: track.id,
				code: track.code,
				title: track.title,
				level: track.level,
				certDomains: track.certDomains,
				prerequisites: track.prerequisites,
				layer,
				row,
				href: `/tracks/${track.id}`
			});
			for (const pre of track.prerequisites) {
				if (trackMap.has(pre)) {
					edges.push({ from: pre, to: track.id });
				}
			}
		});
	}

	return { nodes, edges, maxLayer, maxRows };
}

export function getUpstreamIds(targetId: string, edges: GraphEdge[]): Set<string> {
	const upstream = new Set<string>();
	const queue = [targetId];
	while (queue.length > 0) {
		const cur = queue.shift()!;
		for (const edge of edges) {
			if (edge.to === cur && !upstream.has(edge.from)) {
				upstream.add(edge.from);
				queue.push(edge.from);
			}
		}
	}
	return upstream;
}

export function getDownstreamIds(targetId: string, edges: GraphEdge[]): Set<string> {
	const downstream = new Set<string>();
	const queue = [targetId];
	while (queue.length > 0) {
		const cur = queue.shift()!;
		for (const edge of edges) {
			if (edge.from === cur && !downstream.has(edge.to)) {
				downstream.add(edge.to);
				queue.push(edge.to);
			}
		}
	}
	return downstream;
}

export function matchesCertFilter(node: GraphNode, cert: 'All' | CertCode): boolean {
	if (cert === 'All') return true;
	return node.certDomains.includes(cert);
}
