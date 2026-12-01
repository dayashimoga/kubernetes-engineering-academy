import type { CertCode, KnowledgeCheckQuestion } from '@kea/contracts';
import { getApiBaseUrl } from '#lib/api/labs.ts';
import { getAllLessons } from '#lib/data/curriculum.ts';

export interface CertDomainWeight {
	name: string;
	weight: number;
}

export interface CertBlueprint {
	code: CertCode;
	name: string;
	format: string;
	durationMinutes: number;
	passingPercent: number;
	mappedTracks: string[];
	practicalScenarios: string[];
	domains: CertDomainWeight[];
}

export interface ExamQuestion extends KnowledgeCheckQuestion {
	lessonId: string;
	lessonTitle: string;
}

export interface ExamQuestionResult {
	id: string;
	prompt: string;
	correct: boolean;
	chosenIndex: number;
	correctIndex: number;
	explanation: string;
}

export interface GradedExamAttempt {
	id: string;
	certCode: CertCode;
	startedAt: string;
	submittedAt: string;
	passingPercent: number;
	score: number;
	passed: boolean;
	results: ExamQuestionResult[];
	source: 'backend' | 'offline';
}

export const CERT_BLUEPRINTS: CertBlueprint[] = [
	{
		code: 'KCNA',
		name: 'Kubernetes and Cloud Native Associate',
		format: 'Conceptual & Architecture Verification',
		durationMinutes: 30,
		passingPercent: 75,
		mappedTracks: ['T0', 'T1', 'T2', 'T3', 'T4', 'T6', 'T8'],
		practicalScenarios: ['scn-crashloop-config', 'scn-oom-memory-limit'],
		domains: [
			{ name: 'Kubernetes Fundamentals', weight: 46 },
			{ name: 'Container Orchestration', weight: 22 },
			{ name: 'Cloud Native Architecture', weight: 16 },
			{ name: 'Cloud Native Observability', weight: 8 },
			{ name: 'Cloud Native Application Delivery', weight: 8 }
		]
	},
	{
		code: 'KCSA',
		name: 'Kubernetes and Cloud Native Security Associate',
		format: 'Security Posture & RBAC/PSS Assessment',
		durationMinutes: 30,
		passingPercent: 75,
		mappedTracks: ['T1', 'T2', 'T7'],
		practicalScenarios: ['scn-rbac-sa-forbidden', 'scn-dns-ndots-outage'],
		domains: [
			{ name: 'Kubernetes Cluster Component Security', weight: 22 },
			{ name: 'Kubernetes Security Fundamentals', weight: 22 },
			{ name: 'Kubernetes Threat Model', weight: 16 },
			{ name: 'Platform Security & Compliance', weight: 20 },
			{ name: 'Cloud Native Security Overview', weight: 20 }
		]
	},
	{
		code: 'CKAD',
		name: 'Certified Kubernetes Application Developer',
		format: 'Timed Workload, Config, Probes & Networking',
		durationMinutes: 45,
		passingPercent: 66,
		mappedTracks: ['T1', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8'],
		practicalScenarios: ['scn-crashloop-config', 'scn-gateway-route-mismatch', 'scn-probe-cascade-hpa'],
		domains: [
			{ name: 'Application Design and Build', weight: 20 },
			{ name: 'Application Deployment', weight: 20 },
			{ name: 'Application Observability and Maintenance', weight: 15 },
			{ name: 'Application Environment, Configuration and Security', weight: 25 },
			{ name: 'Services and Networking', weight: 20 }
		]
	},
	{
		code: 'CKA',
		name: 'Certified Kubernetes Administrator',
		format: 'Cluster Admin, Scheduling, Storage & Troubleshooting',
		durationMinutes: 45,
		passingPercent: 66,
		mappedTracks: ['T2', 'T3', 'T4', 'T5', 'T6', 'T8'],
		practicalScenarios: [
			'scn-pending-taint-affinity',
			'scn-pvc-storageclass-pending',
			'scn-pdb-drain-deadlock',
			'scn-etcd-dr-failover'
		],
		domains: [
			{ name: 'Troubleshooting', weight: 30 },
			{ name: 'Cluster Architecture, Installation & Configuration', weight: 25 },
			{ name: 'Services & Networking', weight: 20 },
			{ name: 'Workloads & Scheduling', weight: 15 },
			{ name: 'Storage', weight: 10 }
		]
	},
	{
		code: 'CKS',
		name: 'Certified Kubernetes Security Specialist',
		format: 'Cluster Hardening, RBAC/PSS & Supply Chain',
		durationMinutes: 45,
		passingPercent: 67,
		mappedTracks: ['T0', 'T1', 'T4', 'T7', 'T8'],
		practicalScenarios: ['scn-dns-ndots-outage', 'scn-rbac-sa-forbidden', 'scn-etcd-dr-failover'],
		domains: [
			{ name: 'System Hardening & Minimize Microservice Vulnerabilities', weight: 30 },
			{ name: 'Cluster Setup & Hardening', weight: 30 },
			{ name: 'Supply Chain Security', weight: 20 },
			{ name: 'Monitoring, Logging and Runtime Security', weight: 20 }
		]
	}
];

const EXAM_STORAGE_KEY = 'kea-exam-attempts-v1';

export function getQuestionsForCert(certCode: CertCode): ExamQuestion[] {
	const out: ExamQuestion[] = [];
	for (const lesson of getAllLessons()) {
		if (!lesson.certDomains.includes(certCode)) continue;
		for (const chk of lesson.checks ?? []) {
			out.push({
				...chk,
				lessonId: lesson.id,
				lessonTitle: lesson.title
			});
		}
	}
	return out;
}

export function computeCertReadiness(certCode: CertCode, completedIds: string[]): number {
	const aligned = getAllLessons().filter((l) => l.certDomains.includes(certCode));
	if (aligned.length === 0) return 0;
	const done = new Set(completedIds);
	const count = aligned.filter((l) => done.has(l.id)).length;
	return Math.round((count / aligned.length) * 100);
}

export function gradeExamOffline(
	certCode: CertCode,
	questions: ExamQuestion[],
	answers: Record<string, number>,
	startedAt: string,
	nowIso = new Date().toISOString()
): GradedExamAttempt {
	const bp = CERT_BLUEPRINTS.find((b) => b.code === certCode) ?? CERT_BLUEPRINTS[0];
	let correctCount = 0;
	const results: ExamQuestionResult[] = questions.map((q) => {
		const chosenIndex = answers[q.id] ?? -1;
		const correct = chosenIndex === q.correctIndex;
		if (correct) correctCount++;
		return {
			id: q.id,
			prompt: q.prompt,
			correct,
			chosenIndex,
			correctIndex: q.correctIndex,
			explanation: q.explanation
		};
	});

	const score = questions.length > 0 ? Math.round((correctCount / questions.length) * 100) : 0;
	return {
		id: `exam-${Date.now().toString(36)}`,
		certCode,
		startedAt,
		submittedAt: nowIso,
		passingPercent: bp.passingPercent,
		score,
		passed: score >= bp.passingPercent,
		results,
		source: 'offline'
	};
}

export function loadLocalExamAttempts(): GradedExamAttempt[] {
	if (typeof window === 'undefined') return [];
	try {
		const raw = window.localStorage.getItem(EXAM_STORAGE_KEY);
		if (!raw) return [];
		return JSON.parse(raw) as GradedExamAttempt[];
	} catch {
		return [];
	}
}

export function saveExamAttempt(attempt: GradedExamAttempt): GradedExamAttempt[] {
	const updated = [attempt, ...loadLocalExamAttempts().filter((a) => a.id !== attempt.id)];
	if (typeof window !== 'undefined') {
		window.localStorage.setItem(EXAM_STORAGE_KEY, JSON.stringify(updated));
	}
	return updated;
}

export async function startAndGradeWithBackendFallback(
	certCode: CertCode,
	questions: ExamQuestion[],
	answers: Record<string, number>,
	startedAt: string,
	fetchFn: typeof fetch = fetch,
	baseUrl = getApiBaseUrl()
): Promise<GradedExamAttempt> {
	try {
		const startResp = await fetchFn(`${baseUrl}/api/v1/exams/start`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ certCode })
		});
		if (startResp.ok) {
			const started = (await startResp.json()) as { id: string };
			const subResp = await fetchFn(`${baseUrl}/api/v1/exams/${encodeURIComponent(started.id)}/submit`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ answers })
			});
			if (subResp.ok) {
				const graded = (await subResp.json()) as Omit<GradedExamAttempt, 'source'>;
				const record: GradedExamAttempt = { ...graded, source: 'backend' };
				saveExamAttempt(record);
				return record;
			}
		}
	} catch {
		// Backend offline: grade deterministically offline against curriculum answer keys
	}
	const localRecord = gradeExamOffline(certCode, questions, answers, startedAt);
	saveExamAttempt(localRecord);
	return localRecord;
}
