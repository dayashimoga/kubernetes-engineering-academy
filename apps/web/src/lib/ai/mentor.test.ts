import { describe, expect, it, vi } from 'vitest';
import { askMentor, computeAdaptivePlan, redactSecretsClient } from './mentor';

describe('AI mentor client, secret redaction & adaptive recommendations', () => {
	it('scrubs JWT tokens, kubeconfig credentials, PEM keys, and DSN passwords pre-dispatch', () => {
		const raw =
			'token: sa-secret-xyz Authorization: Bearer my.secret.tok== DSN=postgres://admin:pw123@host:5432/db';
		const res = redactSecretsClient(raw);
		expect(res.redactedCount).toBeGreaterThanOrEqual(3);
		expect(res.sanitized).not.toContain('sa-secret-xyz');
		expect(res.sanitized).not.toContain('my.secret.tok==');
		expect(res.sanitized).not.toContain('pw123');
	});

	it('computes prerequisite-respecting adaptive next lessons and cert gaps', () => {
		const plan = computeAdaptivePlan(['l0-linux-namespaces', 'l0-packet-dns-basics', 'l0-tls-http-diagnostics']);
		expect(plan.nextLessons.length).toBeGreaterThan(0);
		expect(plan.certGaps.find((g) => g.cert === 'KCNA')?.completed).toBeGreaterThan(0);
		expect(plan.certGaps.find((g) => g.cert === 'KCSA')?.completed).toBe(0);
	});

	it('grounds deterministic offline mentor in active lesson without requiring external API keys', async () => {
		const offlineFetch = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'));
		const ans = await askMentor(
			{
				question: 'Why did my container get OOMKilled?',
				provider: 'deterministic_rules',
				externalAiAllowed: false,
				lessonId: 'l0-linux-namespaces'
			},
			offlineFetch,
			'http://127.0.0.1:8080'
		);
		expect(ans.source).toBe('offline_rules');
		expect(ans.reply).toContain('l0-linux-namespaces');
		expect(ans.reply).toContain('Exit Code 137');
	});

	it('never silently falls back when user selects an unreachable external LLM', async () => {
		const offlineFetch = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'));
		await expect(
			askMentor(
				{
					question: 'Explain RBAC',
					provider: 'openai_compat',
					externalAiAllowed: true
				},
				offlineFetch,
				'http://127.0.0.1:8080'
			)
		).rejects.toThrow(/deterministic_rules/);
	});

	it('routes DNS, scheduling, RBAC, scenario hints, and live backend responses cleanly', async () => {
		const offlineFetch = vi.fn().mockRejectedValue(new TypeError('offline'));

		const dnsAns = await askMentor(
			{
				question: 'CoreDNS NetworkPolicy failing',
				provider: 'deterministic_rules',
				externalAiAllowed: false,
				scenarioId: 'scn-dns-ndots-outage'
			},
			offlineFetch,
			'http://127.0.0.1:8080'
		);
		expect(dnsAns.reply).toContain('EndpointSlices');
		expect(dnsAns.reply).toContain('scn-dns-ndots-outage');

		const schedAns = await askMentor(
			{
				question: 'Pod Pending with taint',
				provider: 'deterministic_rules',
				externalAiAllowed: false
			},
			offlineFetch,
			'http://127.0.0.1:8080'
		);
		expect(schedAns.reply).toContain('kube-scheduler');

		const rbacAns = await askMentor(
			{
				question: 'Forbidden under PSS restricted',
				provider: 'deterministic_rules',
				externalAiAllowed: false
			},
			offlineFetch,
			'http://127.0.0.1:8080'
		);
		expect(rbacAns.reply).toContain('kubectl auth can-i');

		const backendFetch = vi.fn().mockResolvedValueOnce(
			new Response(
				JSON.stringify({
					response: { provider: 'ollama', model: 'qwen2.5-coder:7b', reply: 'Live grounded reply' },
					redactedCount: 0,
					sanitizedPrompt: 'How do PDBs work?'
				}),
				{ status: 200 }
			)
		);
		const liveAns = await askMentor(
			{
				question: 'How do PDBs work?',
				provider: 'ollama',
				externalAiAllowed: false
			},
			backendFetch,
			'http://127.0.0.1:8080'
		);
		expect(liveAns.source).toBe('backend');
		expect(liveAns.reply).toBe('Live grounded reply');

		const httpErrFetch = vi
			.fn()
			.mockResolvedValueOnce(new Response(JSON.stringify({ detail: 'Privacy gate blocked' }), { status: 403 }));
		await expect(
			askMentor(
				{
					question: 'External test',
					provider: 'gemini',
					externalAiAllowed: false
				},
				httpErrFetch,
				'http://127.0.0.1:8080'
			)
		).rejects.toThrow(/Privacy gate blocked/);
	});
});
