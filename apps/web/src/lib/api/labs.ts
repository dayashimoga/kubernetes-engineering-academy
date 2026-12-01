export type RuntimeKind = 'local_kind' | 'remote';

export interface RuntimeCapability {
	available: boolean;
	endpoint?: string;
	reason?: string;
}

export interface CapabilitiesResponse {
	curriculumVersion: string;
	kubernetesVersion: string;
	simulationEnabled: boolean;
	strictNoFallback: boolean;
	podmanMaxGb: number;
	runtimes: Record<RuntimeKind, RuntimeCapability>;
}

export interface LabSession {
	id: string;
	labId: string;
	clusterName: string;
	namespace: string;
	runtimeKind: RuntimeKind;
	status: string;
	storageBytes: number;
	createdAt: string;
	expiresAt: string;
}

export interface CreateSessionResponse {
	session: LabSession;
	terminalToken: string;
}

export interface VerifyCheck {
	name: string;
	passed: boolean;
	detail: string;
}

export interface VerifyResponse {
	passed: boolean;
	checks: VerifyCheck[];
}

export interface ProblemDetail {
	type?: string;
	title: string;
	status: number;
	detail: string;
	code?: string;
	remediation?: string;
}

export class LabApiError extends Error {
	readonly problem: ProblemDetail;

	constructor(problem: ProblemDetail) {
		super(problem.detail || problem.title);
		this.name = 'LabApiError';
		this.problem = problem;
	}
}

export function getApiBaseUrl(): string {
	if (typeof window !== 'undefined') {
		const configured = (window as unknown as { __KEA_API_BASE__?: string }).__KEA_API_BASE__;
		if (configured && configured.trim().length > 0) {
			return configured.replace(/\/+$/, '');
		}
	}
	return 'http://127.0.0.1:8080';
}

export function terminalWebSocketUrl(sessionId: string, token: string, baseUrl = getApiBaseUrl()): string {
	const wsBase = baseUrl.replace(/^http:/i, 'ws:').replace(/^https:/i, 'wss:');
	return `${wsBase}/api/v1/labs/sessions/${encodeURIComponent(sessionId)}/terminal?token=${encodeURIComponent(token)}`;
}

async function requestJson<T>(
	path: string,
	init: RequestInit = {},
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
			title: 'KEA Backend API Unreachable',
			detail:
				err instanceof Error
					? `Cannot reach ${baseUrl} (${err.message}).`
					: `Cannot reach ${baseUrl}.`,
			code: 'API_UNREACHABLE',
			remediation:
				'Start the Go backend (go -C apps/backend run ./cmd/kea-api) and local lab-agent (go -C apps/lab-agent run ./cmd/kea-lab-agent).'
		});
	}

	if (!response.ok) {
		let parsed: Partial<ProblemDetail> = {};
		try {
			parsed = (await response.json()) as Partial<ProblemDetail>;
		} catch {
			// Fallback below when upstream error body is non-JSON
		}
		throw new LabApiError({
			status: parsed.status ?? response.status,
			title: parsed.title ?? response.statusText ?? 'Lab Request Failed',
			detail: parsed.detail ?? `Backend returned HTTP ${response.status}.`,
			code: parsed.code ?? 'LAB_REQUEST_FAILED',
			remediation: parsed.remediation
		});
	}

	if (response.status === 204) {
		return undefined as T;
	}
	return (await response.json()) as T;
}

export function fetchCapabilities(fetchFn: typeof fetch = fetch, baseUrl?: string): Promise<CapabilitiesResponse> {
	return requestJson<CapabilitiesResponse>('/api/v1/capabilities', { method: 'GET' }, fetchFn, baseUrl);
}

export function createLabSession(
	labId: string,
	runtime: RuntimeKind = 'local_kind',
	fetchFn: typeof fetch = fetch,
	baseUrl?: string
): Promise<CreateSessionResponse> {
	return requestJson<CreateSessionResponse>(
		'/api/v1/labs/sessions',
		{ method: 'POST', body: JSON.stringify({ labId, runtime }) },
		fetchFn,
		baseUrl
	);
}

export function applySessionManifest(
	sessionId: string,
	yaml: string,
	fetchFn: typeof fetch = fetch,
	baseUrl?: string
): Promise<{ output: string }> {
	return requestJson<{ output: string }>(
		`/api/v1/labs/sessions/${encodeURIComponent(sessionId)}/apply`,
		{ method: 'POST', body: JSON.stringify({ yaml }) },
		fetchFn,
		baseUrl
	);
}

export function verifySession(
	sessionId: string,
	fetchFn: typeof fetch = fetch,
	baseUrl?: string
): Promise<VerifyResponse> {
	return requestJson<VerifyResponse>(
		`/api/v1/labs/sessions/${encodeURIComponent(sessionId)}/verify`,
		{ method: 'POST' },
		fetchFn,
		baseUrl
	);
}

export function deleteLabSession(
	sessionId: string,
	fetchFn: typeof fetch = fetch,
	baseUrl?: string
): Promise<void> {
	return requestJson<void>(
		`/api/v1/labs/sessions/${encodeURIComponent(sessionId)}`,
		{ method: 'DELETE' },
		fetchFn,
		baseUrl
	);
}
