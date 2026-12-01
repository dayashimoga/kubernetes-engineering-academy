import { LabApiError, getApiBaseUrl, type LabSession, type ProblemDetail } from './labs';

export interface StartScenarioResponse {
	scenarioId: string;
	session: LabSession;
	terminalToken: string;
	injectedFaults: string[];
	initialTelemetry: string;
}

export interface AssertionEvaluation {
	id: string;
	type: string;
	title: string;
	passed: boolean;
	expected: string;
	observed: string;
}

export interface ScenarioAttempt {
	scenarioId: string;
	sessionId: string;
	passed: boolean;
	score: number;
	evaluations: AssertionEvaluation[];
	gradedAt: string;
}

export interface GradeScenarioResponse {
	attempt: ScenarioAttempt;
	postMortem?: string;
}

async function scenarioRequest<T>(
	path: string,
	init: RequestInit,
	fetchFn: typeof fetch = fetch,
	baseUrl = getApiBaseUrl()
): Promise<T> {
	let response: Response;
	try {
		response = await fetchFn(`${baseUrl}${path}`, {
			...init,
			headers: {
				'Content-Type': 'application/json',
				...(init.headers ?? {})
			}
		});
	} catch (err) {
		throw new LabApiError({
			status: 503,
			title: 'KEA Scenario Engine Unreachable',
			detail:
				err instanceof Error
					? `Cannot reach scenario engine at ${baseUrl} (${err.message}).`
					: `Cannot reach scenario engine at ${baseUrl}.`,
			code: 'SCENARIO_API_UNREACHABLE',
			remediation:
				'Start the Go backend (go -C apps/backend run ./cmd/kea-api) and lab-agent (go -C apps/lab-agent run ./cmd/kea-lab-agent) before starting fault-injected clusters.'
		});
	}

	if (!response.ok) {
		let parsed: Partial<ProblemDetail> = {};
		try {
			parsed = (await response.json()) as Partial<ProblemDetail>;
		} catch {
			// non-json error body
		}
		throw new LabApiError({
			status: parsed.status ?? response.status,
			title: parsed.title ?? response.statusText ?? 'Scenario Request Failed',
			detail: parsed.detail ?? `Backend returned HTTP ${response.status}.`,
			code: parsed.code ?? 'SCENARIO_REQUEST_FAILED',
			remediation: parsed.remediation
		});
	}

	return (await response.json()) as T;
}

export function startScenario(
	scenarioId: string,
	runtime?: string,
	fetchFn: typeof fetch = fetch,
	baseUrl?: string
): Promise<StartScenarioResponse> {
	return scenarioRequest<StartScenarioResponse>(
		`/api/v1/scenarios/${encodeURIComponent(scenarioId)}/start`,
		{ method: 'POST', body: JSON.stringify(runtime ? { runtime } : {}) },
		fetchFn,
		baseUrl
	);
}

export function gradeScenario(
	scenarioId: string,
	sessionId: string,
	fetchFn: typeof fetch = fetch,
	baseUrl?: string
): Promise<GradeScenarioResponse> {
	return scenarioRequest<GradeScenarioResponse>(
		`/api/v1/scenarios/${encodeURIComponent(scenarioId)}/grade`,
		{ method: 'POST', body: JSON.stringify({ sessionId }) },
		fetchFn,
		baseUrl
	);
}

export function fetchScenarioAttempts(
	fetchFn: typeof fetch = fetch,
	baseUrl?: string
): Promise<{ attempts: ScenarioAttempt[] }> {
	return scenarioRequest<{ attempts: ScenarioAttempt[] }>(
		'/api/v1/scenarios/attempts',
		{ method: 'GET' },
		fetchFn,
		baseUrl
	);
}
