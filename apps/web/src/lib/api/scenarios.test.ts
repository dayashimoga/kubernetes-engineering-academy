import { describe, expect, it, vi } from 'vitest';
import { LabApiError } from './labs';
import { fetchScenarioAttempts, gradeScenario, startScenario } from './scenarios';

describe('scenarios API client', () => {
	it('surfaces SCENARIO_API_UNREACHABLE cleanly when backend is offline (zero mock fallback)', async () => {
		const failingFetch = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'));
		await expect(
			startScenario('scn-dns-ndots-outage', 'local_kind', failingFetch, 'http://127.0.0.1:8080')
		).rejects.toBeInstanceOf(LabApiError);
	});

	it('grades live scenarios and unlocks postMortem on passing attempt', async () => {
		const mockFetch = vi
			.fn()
			.mockResolvedValueOnce(
				new Response(
					JSON.stringify({
						attempt: {
							scenarioId: 'scn-dns-ndots-outage',
							sessionId: 's-1',
							passed: true,
							score: 100,
							evaluations: [
								{
									id: 'ep',
									type: 'kubernetes_endpoints_nonempty',
									title: 'Endpoints Ready',
									passed: true,
									expected: '>= 1',
									observed: '1 ready address(es)'
								}
							],
							gradedAt: '2026-12-01T00:00:00Z'
						},
						postMortem: 'CoreDNS UDP 53 unblocked and Service selector matched.'
					}),
					{ status: 200 }
				)
			)
			.mockResolvedValueOnce(new Response(JSON.stringify({ attempts: [] }), { status: 200 }));

		const graded = await gradeScenario('scn-dns-ndots-outage', 's-1', mockFetch, 'http://127.0.0.1:8080');
		expect(graded.attempt.passed).toBe(true);
		expect(graded.postMortem).toContain('CoreDNS');

		const list = await fetchScenarioAttempts(mockFetch, 'http://127.0.0.1:8080');
		expect(list.attempts).toEqual([]);
	});
});
