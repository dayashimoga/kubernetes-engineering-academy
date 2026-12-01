import { getApiBaseUrl } from '#lib/api/labs.ts';
import type { LearningMode } from '#lib/types/learning.ts';

export interface QueuedProgressEvent {
	clientEventId: string;
	lessonId: string;
	mode: LearningMode;
	status: 'not_started' | 'in_progress' | 'completed';
	score: number;
	queuedAt: string;
}

const SYNC_QUEUE_KEY = 'kea.pendingSyncQueue';

export function loadPendingSyncQueue(): QueuedProgressEvent[] {
	if (typeof window === 'undefined') return [];
	try {
		const raw = window.localStorage.getItem(SYNC_QUEUE_KEY);
		if (!raw) return [];
		const parsed: unknown = JSON.parse(raw);
		return Array.isArray(parsed) ? (parsed as QueuedProgressEvent[]) : [];
	} catch {
		return [];
	}
}

function saveQueue(items: QueuedProgressEvent[]): void {
	if (typeof window === 'undefined') return;
	window.localStorage.setItem(SYNC_QUEUE_KEY, JSON.stringify(items));
}

export function enqueueProgressEvent(
	lessonId: string,
	mode: LearningMode,
	status: QueuedProgressEvent['status'],
	score = status === 'completed' ? 100 : 50
): QueuedProgressEvent[] {
	const evt: QueuedProgressEvent = {
		clientEventId: `evt-${lessonId}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
		lessonId,
		mode,
		status,
		score,
		queuedAt: new Date().toISOString()
	};
	const next = [...loadPendingSyncQueue(), evt];
	saveQueue(next);
	return next;
}

export async function flushPendingSyncQueue(
	fetchFn: typeof fetch = fetch,
	baseUrl = getApiBaseUrl()
): Promise<{ synced: number; remaining: number }> {
	const queue = loadPendingSyncQueue();
	if (queue.length === 0) {
		return { synced: 0, remaining: 0 };
	}

	const remaining: QueuedProgressEvent[] = [];
	let synced = 0;

	for (const evt of queue) {
		try {
			const resp = await fetchFn(`${baseUrl}/api/v1/progress/events`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(evt)
			});
			if (resp.ok || resp.status === 200 || resp.status === 201) {
				synced += 1;
			} else if (resp.status >= 400 && resp.status < 500) {
				// Permanent validation error: drop instead of infinite retry loop
				continue;
			} else {
				remaining.push(evt);
			}
		} catch {
			remaining.push(evt);
		}
	}

	saveQueue(remaining);
	return { synced, remaining: remaining.length };
}
