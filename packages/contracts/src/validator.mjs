import { parseAllDocuments } from 'yaml';

const VALID_LEVELS = new Set(['Beginner', 'Intermediate', 'Advanced', 'Expert']);
const VALID_CERTS = new Set(['KCNA', 'KCSA', 'CKAD', 'CKA', 'CKS']);
const VALID_MODES = ['guided', 'explore', 'challenge'];

function detectCycle(adjacency, errors, label) {
	const state = new Map(); // 0/undefined = unvisited, 1 = visiting, 2 = visited

	function dfs(node, trail) {
		const cur = state.get(node);
		if (cur === 2) return;
		if (cur === 1) {
			errors.push(`${label} prerequisite cycle detected: ${[...trail, node].join(' -> ')}`);
			return;
		}
		state.set(node, 1);
		const deps = adjacency.get(node) ?? [];
		for (const dep of deps) {
			if (adjacency.has(dep)) {
				dfs(dep, [...trail, node]);
			}
		}
		state.set(node, 2);
	}

	for (const node of adjacency.keys()) {
		if (!state.has(node)) dfs(node, []);
	}
}

/**
 * Deterministically validates a versioned KEA curriculum bundle:
 * - Schema & version invariants
 * - Track & lesson bidirectional integrity
 * - Acyclic prerequisite DAGs
 * - YAML & Kubernetes manifest syntax
 * - Official reference URLs & knowledge checks
 */
export function validateCurriculumBundle(bundle) {
	const errors = [];

	if (!bundle || typeof bundle !== 'object') {
		return { valid: false, errors: ['Curriculum bundle must be an object'], stats: { tracks: 0, lessons: 0 } };
	}

	if (bundle.schemaVersion !== '1.0.0') {
		errors.push(`Unsupported schemaVersion "${bundle.schemaVersion}" (expected "1.0.0")`);
	}
	if (!/^\d+\.\d+\.\d+$/.test(String(bundle.curriculumVersion ?? ''))) {
		errors.push(`Invalid curriculumVersion "${bundle.curriculumVersion}" (expected semver)`);
	}
	if (!/^v\d+\.\d+$/.test(String(bundle.defaultKubernetesVersion ?? ''))) {
		errors.push(`Invalid defaultKubernetesVersion "${bundle.defaultKubernetesVersion}"`);
	}
	if (!Array.isArray(bundle.tracks) || bundle.tracks.length === 0) {
		errors.push('tracks must be a non-empty array');
	}
	if (!bundle.lessons || typeof bundle.lessons !== 'object') {
		errors.push('lessons must be an object map');
	}

	if (errors.length > 0) {
		return { valid: false, errors, stats: { tracks: 0, lessons: 0 } };
	}

	const trackIds = new Set();
	const trackAdj = new Map();
	const declaredInTracks = new Set();

	for (const track of bundle.tracks) {
		if (!track.id || !/^[a-z0-9-]+$/.test(track.id)) {
			errors.push(`Invalid track id "${track.id}"`);
			continue;
		}
		if (trackIds.has(track.id)) {
			errors.push(`Duplicate track id "${track.id}"`);
		}
		trackIds.add(track.id);
		trackAdj.set(track.id, Array.isArray(track.prerequisites) ? track.prerequisites : []);

		if (!VALID_LEVELS.has(track.level)) {
			errors.push(`Track "${track.id}" has invalid level "${track.level}"`);
		}
		if (!Array.isArray(track.certDomains)) {
			errors.push(`Track "${track.id}" missing certDomains array`);
		} else {
			for (const cert of track.certDomains) {
				if (!VALID_CERTS.has(cert)) {
					errors.push(`Track "${track.id}" has unknown certDomain "${cert}"`);
				}
			}
		}
		if (!Array.isArray(track.lessonIds) || track.lessonIds.length === 0) {
			errors.push(`Track "${track.id}" must reference at least 1 lesson`);
		} else {
			for (const lid of track.lessonIds) {
				declaredInTracks.add(lid);
				const lesson = bundle.lessons[lid];
				if (!lesson) {
					errors.push(`Track "${track.id}" references missing lesson "${lid}"`);
				} else if (lesson.trackId !== track.id) {
					errors.push(`Lesson "${lid}" has trackId "${lesson.trackId}" but is listed under "${track.id}"`);
				}
			}
		}
	}

	for (const track of bundle.tracks) {
		for (const pre of track.prerequisites ?? []) {
			if (!trackIds.has(pre)) {
				errors.push(`Track "${track.id}" references unknown prerequisite track "${pre}"`);
			}
		}
	}
	detectCycle(trackAdj, errors, 'Track');

	const lessonEntries = Object.entries(bundle.lessons);
	const lessonIds = new Set(Object.keys(bundle.lessons));
	const lessonAdj = new Map();

	for (const [key, lesson] of lessonEntries) {
		if (!lesson || typeof lesson !== 'object') {
			errors.push(`Lesson "${key}" is invalid`);
			continue;
		}
		if (lesson.id !== key) {
			errors.push(`Lesson key "${key}" does not match lesson.id "${lesson.id}"`);
		}
		if (!trackIds.has(lesson.trackId)) {
			errors.push(`Lesson "${key}" references unknown trackId "${lesson.trackId}"`);
		}
		if (!declaredInTracks.has(key)) {
			errors.push(`Lesson "${key}" is orphaned (not listed in track "${lesson.trackId}" lessonIds)`);
		}
		if (typeof lesson.estimatedMinutes !== 'number' || lesson.estimatedMinutes <= 0) {
			errors.push(`Lesson "${key}" must have positive estimatedMinutes`);
		}
		if (!/^v\d+\.\d+$/.test(String(lesson.kubernetesVersion ?? ''))) {
			errors.push(`Lesson "${key}" has invalid kubernetesVersion "${lesson.kubernetesVersion}"`);
		}

		lessonAdj.set(key, Array.isArray(lesson.prerequisites) ? lesson.prerequisites : []);
		for (const pre of lesson.prerequisites ?? []) {
			if (!lessonIds.has(pre)) {
				errors.push(`Lesson "${key}" references unknown prerequisite "${pre}"`);
			}
		}

		for (const cert of lesson.certDomains ?? []) {
			if (!VALID_CERTS.has(cert)) {
				errors.push(`Lesson "${key}" has unknown certDomain "${cert}"`);
			}
		}

		if (!Array.isArray(lesson.narrativeBlocks) || lesson.narrativeBlocks.length === 0) {
			errors.push(`Lesson "${key}" must have at least one narrativeBlock`);
		}

		// Modes
		for (const mode of VALID_MODES) {
			const m = lesson.modes?.[mode];
			if (!m || !m.summary || !Array.isArray(m.steps) || m.steps.length === 0) {
				errors.push(`Lesson "${key}" missing complete "${mode}" mode guide`);
			}
		}

		// Diagram integrity
		if (!lesson.diagram || !Array.isArray(lesson.diagram.nodes) || lesson.diagram.nodes.length === 0) {
			errors.push(`Lesson "${key}" missing diagram nodes`);
		} else if (!Array.isArray(lesson.diagram.steps) || lesson.diagram.steps.length === 0) {
			errors.push(`Lesson "${key}" missing diagram steps`);
		} else {
			const nodeIds = new Set(lesson.diagram.nodes.map((n) => n.id));
			for (const step of lesson.diagram.steps) {
				for (const activeId of step.activeNodes ?? []) {
					if (!nodeIds.has(activeId)) {
						errors.push(`Lesson "${key}" diagram step "${step.id}" references unknown node "${activeId}"`);
					}
				}
			}
		}

		// Official references
		if (!Array.isArray(lesson.officialRefs) || lesson.officialRefs.length === 0) {
			errors.push(`Lesson "${key}" must cite at least one official reference`);
		} else {
			for (const ref of lesson.officialRefs) {
				if (!/^https:\/\/.+/.test(String(ref?.url ?? ''))) {
					errors.push(`Lesson "${key}" has invalid officialRef URL "${ref?.url}"`);
				}
			}
		}

		// YAML & Kubernetes manifest validation
		if (!lesson.yamlSnippet?.filename || !lesson.yamlSnippet?.code) {
			errors.push(`Lesson "${key}" missing yamlSnippet`);
		} else if (/\.ya?ml$/i.test(lesson.yamlSnippet.filename)) {
			const docs = parseAllDocuments(lesson.yamlSnippet.code);
			if (docs.length === 0) {
				errors.push(`Lesson "${key}" YAML snippet "${lesson.yamlSnippet.filename}" is empty`);
			}
			for (const doc of docs) {
				if (doc.errors.length > 0) {
					errors.push(
						`Lesson "${key}" YAML parse error in ${lesson.yamlSnippet.filename}: ${doc.errors[0].message}`
					);
					continue;
				}
				const obj = doc.toJSON();
				if (lesson.yamlSnippet.isKubernetesManifest !== false) {
					if (!obj || typeof obj !== 'object' || !obj.apiVersion || !obj.kind) {
						errors.push(
							`Lesson "${key}" Kubernetes manifest "${lesson.yamlSnippet.filename}" missing apiVersion or kind`
						);
					} else if (
						!obj.metadata?.name &&
						!obj.metadata?.generateName &&
						obj.kind !== 'Kustomization'
					) {
						errors.push(
							`Lesson "${key}" Kubernetes manifest "${lesson.yamlSnippet.filename}" missing metadata.name`
						);
					}
				}
			}
		}

		// Knowledge Checks validation
		if (lesson.checks !== undefined) {
			if (!Array.isArray(lesson.checks)) {
				errors.push(`Lesson "${key}" checks must be an array`);
			} else {
				for (const chk of lesson.checks) {
					if (!chk.id || !chk.prompt || !Array.isArray(chk.options) || chk.options.length < 2) {
						errors.push(`Lesson "${key}" check "${chk?.id}" must have prompt and >=2 options`);
						continue;
					}
					if (
						typeof chk.correctIndex !== 'number' ||
						chk.correctIndex < 0 ||
						chk.correctIndex >= chk.options.length
					) {
						errors.push(`Lesson "${key}" check "${chk.id}" has out-of-bounds correctIndex`);
					}
					if (!chk.explanation) {
						errors.push(`Lesson "${key}" check "${chk.id}" missing explanation`);
					}
				}
			}
		}
	}

	detectCycle(lessonAdj, errors, 'Lesson');

	return {
		valid: errors.length === 0,
		errors,
		stats: {
			tracks: bundle.tracks.length,
			lessons: lessonEntries.length
		}
	};
}
