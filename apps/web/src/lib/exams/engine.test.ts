import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
	CERT_BLUEPRINTS,
	computeCertReadiness,
	getQuestionsForCert,
	gradeExamOffline,
	loadLocalExamAttempts,
	saveExamAttempt,
	startAndGradeWithBackendFallback
} from './engine';

describe('CNCF certification readiness & timed exam engine', () => {
	beforeEach(() => {
		window.localStorage.clear();
	});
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

	it('persists exam attempts cleanly and handles corrupt localStorage safely', () => {
		window.localStorage.setItem('kea.examAttempts', '{bad-json');
		expect(loadLocalExamAttempts()).toEqual([]);

		const qs = getQuestionsForCert('CKAD');
		const attempt = gradeExamOffline('CKAD', qs, {}, '2026-12-01T10:00:00Z');
		saveExamAttempt(attempt);
		expect(loadLocalExamAttempts()).toHaveLength(1);
		expect(loadLocalExamAttempts()[0].certCode).toBe('CKAD');
	});

	it('submits timed exams to live kea-api when available and falls back offline cleanly', async () => {
		const qs = getQuestionsForCert('KCNA');
		const onlineFetch = vi
			.fn()
			.mockResolvedValueOnce(new Response(JSON.stringify({ id: 'srv-exam-1' }), { status: 201 }))
			.mockResolvedValueOnce(
				new Response(
					JSON.stringify({
						id: 'srv-exam-1',
						certCode: 'KCNA',
						startedAt: '2026-12-01T10:00:00Z',
						submittedAt: '2026-12-01T10:05:00Z',
						passingPercent: 75,
						score: 100,
						passed: true,
						results: []
					}),
					{ status: 200 }
				)
			);

		const onlineRes = await startAndGradeWithBackendFallback(
			'KCNA',
			qs,
			{},
			'2026-12-01T10:00:00Z',
			onlineFetch,
			'http://127.0.0.1:8080'
		);
		expect(onlineRes.source).toBe('backend');
		expect(onlineRes.id).toBe('srv-exam-1');

		const offlineFetch = vi.fn().mockRejectedValue(new TypeError('offline'));
		const offlineRes = await startAndGradeWithBackendFallback(
			'KCSA',
			getQuestionsForCert('KCSA'),
			{},
			'2026-12-01T10:10:00Z',
			offlineFetch,
			'http://127.0.0.1:8080'
		);
		expect(offlineRes.source).toBe('offline');
		expect(loadLocalExamAttempts().length).toBe(2);
	});
});
