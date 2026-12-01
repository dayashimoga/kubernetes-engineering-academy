import { describe, expect, it } from 'vitest';
import { validateCurriculumBundle } from '@kea/contracts/validator';
import bundle from '@kea/curriculum/v1';

describe('@kea/contracts curriculum validator', () => {
	it('validates the canonical content/curriculum/v1 bundle', () => {
		const res = validateCurriculumBundle(bundle);
		expect(res.errors).toEqual([]);
		expect(res.valid).toBe(true);
		expect(res.stats.tracks).toBe(11);
		expect(res.stats.lessons).toBe(25);
		for (const lesson of Object.values(bundle.lessons)) {
			expect(lesson.checks?.length).toBeGreaterThanOrEqual(1);
		}
	});

	it('detects lesson prerequisite cycles and missing prerequisites', () => {
		const cloned = structuredClone(bundle);
		const firstId = Object.keys(cloned.lessons)[0] as keyof typeof cloned.lessons;
		const secondId = Object.keys(cloned.lessons)[1] as keyof typeof cloned.lessons;
		(cloned.lessons[firstId] as { prerequisites: string[] }).prerequisites = [secondId];
		(cloned.lessons[secondId] as { prerequisites: string[] }).prerequisites = [firstId];

		const res = validateCurriculumBundle(cloned);
		expect(res.valid).toBe(false);
		expect(res.errors.some((e) => e.includes('Lesson prerequisite cycle detected'))).toBe(true);
	});

	it('rejects malformed Kubernetes YAML manifests', () => {
		const cloned = structuredClone(bundle);
		cloned.lessons['l0-linux-namespaces'].yamlSnippet.code = 'apiVersion: v1\nkind: [broken';
		const res = validateCurriculumBundle(cloned);
		expect(res.valid).toBe(false);
		expect(res.errors.some((e) => e.includes('YAML parse error'))).toBe(true);
	});

	it('rejects Kubernetes YAML missing apiVersion or kind', () => {
		const cloned = structuredClone(bundle);
		cloned.lessons['l0-linux-namespaces'].yamlSnippet.code = 'foo: bar\nbaz: 1\n';
		const res = validateCurriculumBundle(cloned);
		expect(res.valid).toBe(false);
		expect(res.errors.some((e) => e.includes('missing apiVersion or kind'))).toBe(true);
	});
});
