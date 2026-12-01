import { describe, expect, it } from 'vitest';
import { validateScenarioCatalog } from '@kea/contracts/scenario-validator';
import catalog from '@kea/scenarios/catalog';

describe('scenario catalog validator', () => {
	it('validates compiled 10-scenario catalog cleanly', () => {
		const res = validateScenarioCatalog(catalog as never);
		expect(res.errors).toEqual([]);
		expect(res.valid).toBe(true);
		expect(res.stats.scenarios).toBe(10);
	});

	it('covers troubleshooting, networking, storage, security, sre, performance, and dr', () => {
		const categories = new Set(catalog.scenarios.map((s) => s.category));
		for (const expected of ['troubleshooting', 'networking', 'storage', 'security', 'sre', 'performance', 'dr']) {
			expect(categories.has(expected)).toBe(true);
		}
	});

	it('rejects malformed YAML manifests inside fault injectors', () => {
		const broken = structuredClone(catalog);
		broken.scenarios[0].faultInjectors[0].yaml = 'apiVersion: v1\n  bad: [unterminated';
		const res = validateScenarioCatalog(broken as never);
		expect(res.valid).toBe(false);
		expect(res.errors.some((e) => e.includes('YAML syntax error'))).toBe(true);
	});
});
