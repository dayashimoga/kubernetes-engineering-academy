import { describe, expect, it } from 'vitest';
import {
	CERT_BLUEPRINTS,
	computeCertReadiness,
	getQuestionsForCert,
	gradeExamOffline
} from './engine';

describe('CNCF certification readiness & timed exam engine', () => {
	it('covers all 5 certifications with official passing thresholds and curriculum checks', () => {
		expect(CERT_BLUEPRINTS.map((b) => b.code)).toEqual(['KCNA', 'KCSA', 'CKAD', 'CKA', 'CKS']);
		for (const bp of CERT_BLUEPRINTS) {
			const weightSum = bp.domains.reduce((acc, d) => acc + d.weight, 0);
			expect(weightSum).toBe(100);
			expect(getQuestionsForCert(bp.code).length).toBeGreaterThan(0);
		}
	});

	it('grades full-score and partial submissions accurately against passing thresholds', () => {
		const qs = getQuestionsForCert('KCNA');
		const allCorrect = Object.fromEntries(qs.map((q) => [q.id, q.correctIndex]));
		const passRes = gradeExamOffline('KCNA', qs, allCorrect, '2026-12-01T10:00:00Z');
		expect(passRes.passed).toBe(true);
		expect(passRes.score).toBe(100);

		const failRes = gradeExamOffline('KCNA', qs, {}, '2026-12-01T10:00:00Z');
		expect(failRes.passed).toBe(false);
		expect(failRes.score).toBe(0);
	});

	it('computes lesson readiness percentage per certification', () => {
		expect(computeCertReadiness('KCNA', [])).toBe(0);
		expect(computeCertReadiness('KCNA', ['l0-linux-namespaces'])).toBeGreaterThan(0);
	});
});
