import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
	enqueueProgressEvent,
	flushPendingSyncQueue,
	loadPendingSyncQueue
} from './offline-sync';

describe('idempotent offline progress sync queue', () => {
	beforeEach(() => {
		window.localStorage.clear();
	});

	it('queues events locally when offline and retains them if backend unreachable', async () => {
		const queued = enqueueProgressEvent('l0-linux-namespaces', 'guided', 'completed', 100);
		expect(queued).toHaveLength(1);
		expect(queued[0].clientEventId).toMatch(/^evt-l0-linux-namespaces-/);

		const offlineFetch = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'));
		const res = await flushPendingSyncQueue(offlineFetch, 'http://127.0.0.1:8080');
		expect(res).toEqual({ synced: 0, remaining: 1 });
		expect(loadPendingSyncQueue()).toHaveLength(1);
	});

	it('flushes queued events idempotently once backend comes online', async () => {
		enqueueProgressEvent('l0-linux-namespaces', 'guided', 'completed', 100);
		enqueueProgressEvent('l1-oci-container-runtime', 'explore', 'completed', 100);

		const onlineFetch = vi
			.fn()
			.mockResolvedValueOnce(new Response(JSON.stringify({ deduplicated: false }), { status: 201 }))
			.mockResolvedValueOnce(new Response(JSON.stringify({ deduplicated: true }), { status: 200 }));

		const res = await flushPendingSyncQueue(onlineFetch, 'http://127.0.0.1:8080');
		expect(res).toEqual({ synced: 2, remaining: 0 });
		expect(loadPendingSyncQueue()).toHaveLength(0);
	});
});
