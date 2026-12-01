import { getAllLessons, TRACKS } from '#lib/data/curriculum.ts';
import { SCENARIOS } from '#lib/data/scenarios.ts';
import { CERT_BLUEPRINTS } from '#lib/exams/engine.ts';
import { SIMULATORS } from '#lib/sim/engines.ts';
import { GUIDED_PROJECTS, REFERENCE_BLUEPRINTS } from '#lib/studio/engine.ts';
import type { SearchDocument } from '#lib/types/learning.ts';

export type SearchFilterKind = 'all' | SearchDocument['kind'];

export function buildSearchCorpus(): SearchDocument[] {
	const docs: SearchDocument[] = [];

	for (const sim of SIMULATORS) {
		docs.push({
			id: `sim:${sim.id}`,
			kind: 'diagram',
			title: `${sim.title} (Interactive Simulator)`,
			subtitle: `${sim.category} · ${sim.subtitle}`,
			href: `/visuals/${sim.id}`,
			keywords: [sim.trackCode, sim.category, sim.id, 'simulator', 'interactive']
		});
	}

	for (const scn of SCENARIOS) {
		docs.push({
			id: `scenario:${scn.id}`,
			kind: 'scenario',
			title: scn.title,
			subtitle: `Scenario (${scn.category} · ${scn.difficulty}) · ${scn.symptoms[0] ?? ''}`,
			href: `/scenarios/${scn.id}`,
			keywords: [scn.category, scn.difficulty, ...scn.certDomains, ...scn.symptoms]
		});
	}

	for (const bp of REFERENCE_BLUEPRINTS) {
		docs.push({
			id: `studio:bp:${bp.id}`,
			kind: 'studio',
			title: `${bp.title} (Architecture Blueprint)`,
			subtitle: `${bp.industry} · ${bp.summary}`,
			href: '/studio',
			keywords: [bp.industry, ...bp.certDomains, 'architecture', 'blueprint']
		});
	}

	for (const proj of GUIDED_PROJECTS) {
		docs.push({
			id: `studio:proj:${proj.id}`,
			kind: 'studio',
			title: `${proj.title} (Guided Architecture Project)`,
			subtitle: `Difficulty: ${proj.difficulty} · Architecture Studio`,
			href: '/studio',
			keywords: ['architecture', 'studio', 'project', ...proj.requirements]
		});
	}

	for (const bp of CERT_BLUEPRINTS) {
		docs.push({
			id: `cert:${bp.code}`,
			kind: 'track',
			title: `${bp.code}: ${bp.name}`,
			subtitle: `Certification Practice Exam · Pass >= ${bp.passingPercent}%`,
			href: '/certifications',
			keywords: [bp.code, bp.name, ...bp.mappedTracks, ...bp.domains.map((d) => d.name)]
		});
	}

	for (const track of TRACKS) {
		docs.push({
			id: `track:${track.id}`,
			kind: 'track',
			title: `${track.code}: ${track.title}`,
			subtitle: `${track.level} · ${track.summary}`,
			href: `/tracks/${track.id}`,
			keywords: [track.code, track.level, ...track.certDomains, track.summary]
		});
	}

	for (const lesson of getAllLessons()) {
		docs.push({
			id: `lesson:${lesson.id}`,
			kind: 'lesson',
			title: lesson.title,
			subtitle: lesson.subtitle,
			href: `/lessons/${lesson.id}`,
			keywords: [lesson.trackId, lesson.kubernetesVersion, ...lesson.certDomains, ...lesson.concepts]
		});

		docs.push({
			id: `diagram:${lesson.id}`,
			kind: 'diagram',
			title: lesson.diagram.title,
			subtitle: `Interactive simulation · ${lesson.title}`,
			href: `/lessons/${lesson.id}?layout=diagram`,
			keywords: [lesson.diagram.description, ...lesson.diagram.nodes.map((n) => `${n.label} ${n.role}`)]
		});

		docs.push({
			id: `yaml:${lesson.id}`,
			kind: 'yaml',
			title: lesson.yamlSnippet.filename,
			subtitle: `YAML manifest · ${lesson.title}`,
			href: `/lessons/${lesson.id}?layout=lab`,
			keywords: [lesson.yamlSnippet.code]
		});

		for (const cmd of lesson.commands) {
			docs.push({
				id: `cmd:${lesson.id}:${cmd}`,
				kind: 'command',
				title: cmd,
				subtitle: `Command · ${lesson.title}`,
				href: `/lessons/${lesson.id}?layout=lab`,
				keywords: [lesson.title, ...lesson.concepts]
			});
		}

		for (const concept of lesson.concepts) {
			docs.push({
				id: `concept:${lesson.id}:${concept}`,
				kind: 'concept',
				title: concept,
				subtitle: `Concept · ${lesson.title}`,
				href: `/lessons/${lesson.id}`,
				keywords: [lesson.subtitle, ...lesson.certDomains]
			});
		}
	}

	return docs;
}

export interface SearchResult {
	doc: SearchDocument;
	score: number;
}

export function querySearchIndex(
	corpus: SearchDocument[],
	rawQuery: string,
	kind: SearchFilterKind = 'all',
	limit = 20
): SearchResult[] {
	const q = rawQuery.trim().toLowerCase();
	const filtered = kind === 'all' ? corpus : corpus.filter((d) => d.kind === kind);

	if (!q) {
		return filtered.slice(0, limit).map((doc) => ({ doc, score: 1 }));
	}

	const tokens = q.split(/\s+/).filter(Boolean);
	const results: SearchResult[] = [];

	for (const doc of filtered) {
		const titleLower = doc.title.toLowerCase();
		const subLower = doc.subtitle.toLowerCase();
		const kwLower = doc.keywords.join(' ').toLowerCase();

		let score = 0;
		let allTokensMatched = true;

		for (const token of tokens) {
			let tokenScore = 0;
			if (titleLower === token) tokenScore += 100;
			else if (titleLower.startsWith(token)) tokenScore += 60;
			else if (titleLower.includes(token)) tokenScore += 35;

			if (subLower.includes(token)) tokenScore += 18;
			if (kwLower.includes(token)) tokenScore += 10;

			if (tokenScore === 0) {
				allTokensMatched = false;
				break;
			}
			score += tokenScore;
		}

		if (allTokensMatched && score > 0) {
			results.push({ doc, score });
		}
	}

	results.sort((a, b) => b.score - a.score || a.doc.title.localeCompare(b.doc.title));
	return results.slice(0, limit);
}
