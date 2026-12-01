import { describe, expect, it, vi } from 'vitest';
import {
	LabApiError,
	applySessionManifest,
	createLabSession,
	deleteLabSession,
	fetchCapabilities,
	terminalWebSocketUrl,
	verifySession
} from './labs';

describe('labs API client', () => {
	it('builds secure WebSocket URLs preserving tokens', () => {
		expect(terminalWebSocketUrl('sess-1', 'tok-abc', 'http://127.0.0.1:8080')).toBe(
			'ws://127.0.0.1:8080/api/v1/labs/sessions/sess-1/terminal?token=tok-abc'
		);
		expect(terminalWebSocketUrl('sess 2', 'tok+1', 'https://api.kea.dev')).toBe(
			'wss://api.kea.dev/api/v1/labs/sessions/sess%202/terminal?token=tok%2B1'
		);
	});

	it('surfaces RFC 9457 Problem Details cleanly when runtime unavailable (no mock fallback)', async () => {
		const mockFetch = vi.fn().mockResolvedValue(
			new Response(
				JSON.stringify({
					type: 'https://kea.dev/problems/runtime-unavailable',
					title: 'Local Lab Runtime Unavailable',
					status: 503,
					detail: 'Podman socket unreachable.',
					code: 'PODMAN_SOCKET_UNREACHABLE',
					remediation: 'podman machine start'
				}),
				{ status: 503, headers: { 'Content-Type': 'application/problem+json' } }
			)
		);

		await expect(createLabSession('l3-pod-probes', 'local_kind', mockFetch, 'http://127.0.0.1:8080')).rejects.toMatchObject({
			name: 'LabApiError',
			problem: {
				status: 503,
				code: 'PODMAN_SOCKET_UNREACHABLE',
				remediation: 'podman machine start'
			}
		});
	});

	it('returns structured API_UNREACHABLE error on network failure', async () => {
		const failingFetch = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'));

		try {
			await fetchCapabilities(failingFetch, 'http://127.0.0.1:8080');
			expect.unreachable('should have thrown LabApiError');
		} catch (err) {
			expect(err).toBeInstanceOf(LabApiError);
			expect((err as LabApiError).problem.code).toBe('API_UNREACHABLE');
			expect((err as LabApiError).problem.status).toBe(503);
		}
	});

	it('handles session apply, verify, and teardown cleanly', async () => {
		const mockFetch = vi
			.fn()
			.mockResolvedValueOnce(
				new Response(JSON.stringify({ output: 'pod/demo configured' }), { status: 200 })
			)
			.mockResolvedValueOnce(
				new Response(JSON.stringify({ passed: true, checks: [{ name: 'Workloads Running', passed: true, detail: '1/1' }] }), {
					status: 200
				})
			)
			.mockResolvedValueOnce(new Response(null, { status: 204 }));

		const applyRes = await applySessionManifest('sess-1', 'apiVersion: v1', mockFetch, 'http://127.0.0.1:8080');
		expect(applyRes.output).toContain('configured');

		const verifyRes = await verifySession('sess-1', mockFetch, 'http://127.0.0.1:8080');
		expect(verifyRes.passed).toBe(true);

		await expect(deleteLabSession('sess-1', mockFetch, 'http://127.0.0.1:8080')).resolves.toBeUndefined();
	});
});
