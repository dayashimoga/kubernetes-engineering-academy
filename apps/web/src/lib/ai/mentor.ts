import type { CertCode, LessonContent } from '@kea/contracts';
import { getApiBaseUrl } from '#lib/api/labs.ts';
import { getAllLessons, LESSONS, TRACKS } from '#lib/data/curriculum.ts';
import { SCENARIOS, SCENARIOS_BY_ID } from '#lib/data/scenarios.ts';

export type MentorProviderId = 'deterministic_rules' | 'ollama' | 'openai_compat' | 'gemini' | 'anthropic';

export interface CertReadinessGap {
	cert: CertCode;
	completed: number;
	total: number;
	percent: number;
	recommendedLesson?: LessonContent;
}

export interface AdaptivePlan {
	completedCount: number;
	totalLessons: number;
	overallPercent: number;
	nextLessons: LessonContent[];
	certGaps: CertReadinessGap[];
	recommendedScenarios: typeof SCENARIOS;
}

export interface MentorAnswer {
	provider: string;
	model: string;
	reply: string;
	redactedCount: number;
	sanitizedPrompt: string;
	source: 'backend' | 'offline_rules';
}

const REDACT_RULES: { pattern: RegExp; replacement: string }[] = [
	{
		pattern: /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z0-9 ]*PRIVATE KEY-----/g,
		replacement: '[REDACTED:PRIVATE_KEY]'
	},
	{
		pattern: /((?:^|\s)(?:client-certificate-data|client-key-data|certificate-authority-data|token|password)\s*[:=]\s*)\S+/gi,
		replacement: '$1[REDACTED:KUBECONFIG_CREDENTIAL]'
	},
	{
		pattern: /\b(?:Bearer\s+[A-Za-z0-9\-._~+/]+=*|eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{6,})\b/g,
		replacement: '[REDACTED:JWT_OR_TOKEN]'
	},
	{
		pattern: /\b(?:AKIA[0-9A-Z]{16}|AIza[0-9A-Za-z\-_]{20,}|ghp_[A-Za-z0-9]{20,}|sk-[A-Za-z0-9\-_]{16,})\b/g,
		replacement: '[REDACTED:API_KEY]'
	},
	{
		pattern: /([a-zA-Z][a-zA-Z0-9+.-]*:\/\/[^:\s/]+:)([^@\s]+)(@)/g,
		replacement: '$1[REDACTED:PASSWORD]$3'
	}
];

export function redactSecretsClient(input: string): { sanitized: string; redactedCount: number } {
	if (!input) return { sanitized: '', redactedCount: 0 };
	let out = input;
	let count = 0;
	for (const rule of REDACT_RULES) {
		const matches = out.match(rule.pattern);
		if (matches) {
			count += matches.length;
			out = out.replace(rule.pattern, rule.replacement);
		}
	}
	return { sanitized: out, redactedCount: count };
}

export function computeAdaptivePlan(completedIds: string[]): AdaptivePlan {
	const done = new Set(completedIds);
	const allLessons = getAllLessons();
	const nextLessons: LessonContent[] = [];

	for (const track of TRACKS) {
		for (const lid of track.lessonIds) {
			const lesson = LESSONS[lid];
			if (!lesson || done.has(lid)) continue;
			if (lesson.prerequisites.every((p) => done.has(p)) && nextLessons.length < 4) {
				nextLessons.push(lesson);
			}
		}
	}

	const certs: CertCode[] = ['KCNA', 'KCSA', 'CKAD', 'CKA', 'CKS'];
	const certGaps: CertReadinessGap[] = certs.map((cert) => {
		const aligned = allLessons.filter((l) => l.certDomains.includes(cert));
		const completed = aligned.filter((l) => done.has(l.id)).length;
		const recommendedLesson = aligned.find((l) => !done.has(l.id) && l.prerequisites.every((p) => done.has(p)));
		return {
			cert,
			completed,
			total: aligned.length,
			percent: aligned.length > 0 ? Math.round((completed / aligned.length) * 100) : 0,
			recommendedLesson
		};
	});

	const nextIds = new Set(nextLessons.map((l) => l.id));
	const recommendedScenarios = SCENARIOS.filter((s) => s.relatedLessonIds.some((id) => nextIds.has(id))).slice(0, 3);

	return {
		completedCount: done.size,
		totalLessons: allLessons.length,
		overallPercent: allLessons.length > 0 ? Math.round((done.size / allLessons.length) * 100) : 0,
		nextLessons,
		certGaps,
		recommendedScenarios: recommendedScenarios.length > 0 ? recommendedScenarios : SCENARIOS.slice(0, 3)
	};
}

export function deterministicOfflineReply(params: {
	question: string;
	lessonId?: string;
	scenarioId?: string;
	diagnostics?: string;
}): string {
	const parts: string[] = [];
	if (params.lessonId && LESSONS[params.lessonId]) {
		const l = LESSONS[params.lessonId];
		parts.push(`Lesson Grounding (${l.id}): ${l.title}. Key concepts: ${l.concepts.join(', ')}.`);
		if (l.commands.length > 0) {
			parts.push(`Inspect directly with: ${l.commands.join(' | ')}`);
		}
	}
	if (params.scenarioId && SCENARIOS_BY_ID[params.scenarioId]) {
		const s = SCENARIOS_BY_ID[params.scenarioId];
		parts.push(`Scenario Hint (${s.id}): ${s.hints[0] ?? s.symptoms[0]}`);
	}

	const q = `${params.question}\n${params.diagnostics ?? ''}`.toLowerCase();
	if (q.includes('oom') || q.includes('137')) {
		parts.push(
			'OOMKilled (Exit Code 137 = 128 + 9 SIGKILL) occurs when a container hits its cgroups v2 memory.max boundary (`resources.limits.memory`). Compare observed RSS against limits.'
		);
	} else if (q.includes('dns') || q.includes('endpoint') || q.includes('networkpolicy')) {
		parts.push(
			'Service/CoreDNS failures stem from mismatched Pod `spec.selector` labels (empty EndpointSlices) or Egress NetworkPolicies missing UDP/TCP port 53 to `kube-system` (`k8s-app: kube-dns`).'
		);
	} else if (q.includes('pending') || q.includes('taint') || q.includes('affinity')) {
		parts.push(
			'`kube-scheduler` holds a Pod Pending when hard Filter predicates fail (`NodeResourcesFit`, `TaintToleration`, `NodeAffinity`, or unbound PVC). Run `kubectl describe pod` to read exact FailedScheduling events.'
		);
	} else if (q.includes('forbidden') || q.includes('rbac') || q.includes('pss') || q.includes('restricted')) {
		parts.push(
			'Test RBAC directly via `kubectl auth can-i <verb> <resource> --as=system:serviceaccount:<ns>:<sa> -n <ns>`. Under PSS `restricted`, containers require `runAsNonRoot: true`, `allowPrivilegeEscalation: false`, and `capabilities.drop: [ALL]`.'
		);
	} else if (parts.length === 0) {
		parts.push(
			'Diagnostic Workflow: 1) Read `kubectl describe` warning events, 2) Check `kubectl logs --previous`, 3) Verify Service EndpointSlices and RBAC `auth can-i` against live cluster state.'
		);
	}
	return parts.join('\n\n');
}

export async function askMentor(
	params: {
		question: string;
		provider: MentorProviderId;
		externalAiAllowed: boolean;
		lessonId?: string;
		scenarioId?: string;
		diagnostics?: string;
		completedLessonIds?: string[];
	},
	fetchFn: typeof fetch = fetch,
	baseUrl = getApiBaseUrl()
): Promise<MentorAnswer> {
	const scrubbedQ = redactSecretsClient(params.question);
	const scrubbedDiag = redactSecretsClient(params.diagnostics ?? '');
	const totalRedacted = scrubbedQ.redactedCount + scrubbedDiag.redactedCount;

	try {
		const resp = await fetchFn(`${baseUrl}/api/v1/ai/mentor`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({
				sessionKey: 'web-learner',
				provider: params.provider,
				externalAiAllowed: params.externalAiAllowed,
				question: scrubbedQ.sanitized,
				context: {
					lessonId: params.lessonId,
					scenarioId: params.scenarioId,
					diagnostics: scrubbedDiag.sanitized,
					completedLessonIds: params.completedLessonIds ?? []
				}
			})
		});
		if (resp.ok) {
			const data = (await resp.json()) as {
				response: { provider: string; model: string; reply: string };
				redactedCount: number;
				sanitizedPrompt: string;
			};
			return {
				provider: data.response.provider,
				model: data.response.model,
				reply: data.response.reply,
				redactedCount: totalRedacted + (data.redactedCount ?? 0),
				sanitizedPrompt: data.sanitizedPrompt || scrubbedQ.sanitized,
				source: 'backend'
			};
		}
		if (params.provider !== 'deterministic_rules') {
			const errBody = (await resp.json().catch(() => ({}))) as { detail?: string; remediation?: string };
			throw new Error(
				errBody.detail ?? `Provider ${params.provider} unavailable (HTTP ${resp.status}). ${errBody.remediation ?? ''}`
			);
		}
	} catch (err) {
		if (params.provider !== 'deterministic_rules') {
			throw new Error(
				err instanceof Error
					? `${err.message} Switch provider to "deterministic_rules" for offline zero-GPU mentoring.`
					: 'External/Ollama provider unreachable. Switch to "deterministic_rules" for offline guidance.'
			);
		}
	}

	return {
		provider: 'deterministic_rules',
		model: 'kea-offline-knowledge-graph',
		reply: deterministicOfflineReply({
			question: scrubbedQ.sanitized,
			lessonId: params.lessonId,
			scenarioId: params.scenarioId,
			diagnostics: scrubbedDiag.sanitized
		}),
		redactedCount: totalRedacted,
		sanitizedPrompt: scrubbedQ.sanitized,
		source: 'offline_rules'
	};
}
