import { parseAllDocuments } from 'yaml';

const VALID_CATEGORIES = new Set([
	'troubleshooting',
	'networking',
	'storage',
	'security',
	'sre',
	'performance',
	'dr',
	'multi-cluster'
]);
const VALID_DIFFICULTIES = new Set(['beginner', 'intermediate', 'advanced', 'expert']);
const VALID_RUNTIMES = new Set(['local_kind', 'remote_isolated']);
const VALID_CERTS = new Set(['KCNA', 'KCSA', 'CKAD', 'CKA', 'CKS']);
const VALID_INJECTOR_TYPES = new Set([
	'manifest_patch',
	'network_policy',
	'rbac_break',
	'quota_pressure',
	'taint_mismatch'
]);
const VALID_ASSERTION_TYPES = new Set([
	'kubernetes_endpoints_nonempty',
	'kubernetes_pods_ready',
	'kubernetes_pvc_bound',
	'kubernetes_rbac_can_i',
	'pod_http_probe',
	'kubernetes_object_exists'
]);

function validateManifestYaml(yamlText, contextLabel, errors) {
	if (!yamlText || typeof yamlText !== 'string' || yamlText.trim().length < 10) {
		errors.push(`${contextLabel}: YAML manifest is missing or too short`);
		return;
	}
	const docs = parseAllDocuments(yamlText);
	if (docs.length === 0) {
		errors.push(`${contextLabel}: no YAML documents parsed`);
		return;
	}
	for (const doc of docs) {
		if (doc.errors.length > 0) {
			errors.push(`${contextLabel}: YAML syntax error: ${doc.errors[0].message}`);
		}
		const obj = doc.toJSON();
		if (!obj || typeof obj !== 'object' || !obj.apiVersion || !obj.kind) {
			errors.push(`${contextLabel}: Kubernetes manifest must declare apiVersion and kind`);
		}
	}
}

/**
 * Validates a compiled Stage 6 ScenarioCatalog bundle cleanly:
 * - Schema & version invariants
 * - Unique scenario IDs, valid categories/difficulties/runtimes/certs
 * - Syntactically valid setup & fault-injector Kubernetes manifests
 * - Objective grading assertions (never text-only matching)
 */
export function validateScenarioCatalog(catalog) {
	const errors = [];

	if (!catalog || typeof catalog !== 'object') {
		return { valid: false, errors: ['Scenario catalog must be an object'], stats: { scenarios: 0 } };
	}
	if (catalog.schemaVersion !== '1.0.0') {
		errors.push(`Unsupported schemaVersion "${catalog.schemaVersion}"`);
	}
	if (!/^\d+\.\d+\.\d+$/.test(String(catalog.catalogVersion ?? ''))) {
		errors.push(`Invalid catalogVersion "${catalog.catalogVersion}"`);
	}
	if (!Array.isArray(catalog.scenarios) || catalog.scenarios.length === 0) {
		errors.push('scenarios must be a non-empty array');
		return { valid: false, errors, stats: { scenarios: 0 } };
	}

	const seenIds = new Set();
	for (const s of catalog.scenarios) {
		const prefix = `Scenario "${s?.id ?? 'unknown'}"`;
		if (!s || typeof s !== 'object') {
			errors.push('Scenario entry must be an object');
			continue;
		}
		if (!/^scn-[a-z0-9-]+$/.test(String(s.id ?? ''))) {
			errors.push(`${prefix}: id must match ^scn-[a-z0-9-]+$`);
		} else if (seenIds.has(s.id)) {
			errors.push(`${prefix}: duplicate scenario id`);
		} else {
			seenIds.add(s.id);
		}

		if (!VALID_CATEGORIES.has(s.category)) {
			errors.push(`${prefix}: invalid category "${s.category}"`);
		}
		if (!VALID_DIFFICULTIES.has(s.difficulty)) {
			errors.push(`${prefix}: invalid difficulty "${s.difficulty}"`);
		}
		if (!VALID_RUNTIMES.has(s.runtime)) {
			errors.push(`${prefix}: invalid runtime "${s.runtime}"`);
		}
		if (!Array.isArray(s.certDomains) || s.certDomains.some((c) => !VALID_CERTS.has(c))) {
			errors.push(`${prefix}: invalid certDomains`);
		}
		if (!Array.isArray(s.symptoms) || s.symptoms.length === 0) {
			errors.push(`${prefix}: symptoms must be non-empty`);
		}
		if (!s.initialTelemetry || typeof s.initialTelemetry !== 'string') {
			errors.push(`${prefix}: initialTelemetry missing`);
		}
		if (!Array.isArray(s.setupManifests) || s.setupManifests.length === 0) {
			errors.push(`${prefix}: setupManifests must be non-empty`);
		} else {
			for (const m of s.setupManifests) {
				validateManifestYaml(m?.yaml, `${prefix} setupManifest(${m?.filename ?? '?'})`, errors);
			}
		}

		if (!Array.isArray(s.faultInjectors) || s.faultInjectors.length === 0) {
			errors.push(`${prefix}: faultInjectors must be non-empty`);
		} else {
			for (const f of s.faultInjectors) {
				if (!VALID_INJECTOR_TYPES.has(f?.type)) {
					errors.push(`${prefix}: invalid faultInjector type "${f?.type}"`);
				}
				validateManifestYaml(f?.yaml, `${prefix} faultInjector(${f?.id ?? '?'})`, errors);
			}
		}

		if (!Array.isArray(s.hints) || s.hints.length === 0) {
			errors.push(`${prefix}: hints must be non-empty`);
		}
		if (!Array.isArray(s.assertions) || s.assertions.length === 0) {
			errors.push(`${prefix}: assertions must be non-empty`);
		} else {
			for (const a of s.assertions) {
				if (!VALID_ASSERTION_TYPES.has(a?.type)) {
					errors.push(`${prefix}: invalid assertion type "${a?.type}"`);
				}
				if (!a?.namespace || !a?.resourceName) {
					errors.push(`${prefix}: assertion "${a?.id}" missing namespace or resourceName`);
				}
			}
		}

		if (!s.postMortem || s.postMortem.length < 20) {
			errors.push(`${prefix}: postMortem explanation too short`);
		}
		if (!Array.isArray(s.officialRefs) || s.officialRefs.length === 0) {
			errors.push(`${prefix}: officialRefs must be non-empty`);
		} else {
			for (const ref of s.officialRefs) {
				if (!String(ref?.url ?? '').startsWith('https://')) {
					errors.push(`${prefix}: officialRef URL must use https://`);
				}
			}
		}
	}

	return {
		valid: errors.length === 0,
		errors,
		stats: { scenarios: catalog.scenarios.length }
	};
}
