const DB_NAME = 'kea-offline-v1';
const STORE_NAME = 'progress';

export interface OfflineProgressSnapshot {
	id: 'learner';
	completedIds: string[];
	mode: string;
	layout: string;
	updatedAt: string;
}

function openDb(): Promise<IDBDatabase> {
	return new Promise((resolve, reject) => {
		if (typeof indexedDB === 'undefined') {
			reject(new Error('IndexedDB unavailable'));
			return;
		}
		const req = indexedDB.open(DB_NAME, 1);
		req.onupgradeneeded = () => {
			const db = req.result;
			if (!db.objectStoreNames.contains(STORE_NAME)) {
				db.createObjectStore(STORE_NAME, { keyPath: 'id' });
			}
		};
		req.onsuccess = () => resolve(req.result);
		req.onerror = () => reject(req.error);
	});
}

export async function saveOfflineProgress(snapshot: OfflineProgressSnapshot): Promise<void> {
	try {
		const db = await openDb();
		await new Promise<void>((resolve, reject) => {
			const tx = db.transaction(STORE_NAME, 'readwrite');
			tx.objectStore(STORE_NAME).put(snapshot);
			tx.oncomplete = () => resolve();
			tx.onerror = () => reject(tx.error);
		});
		db.close();
	} catch {
		// IndexedDB unavailable in private/jsdom contexts; localStorage remains active
	}
}

export async function loadOfflineProgress(): Promise<OfflineProgressSnapshot | null> {
	try {
		const db = await openDb();
		const res = await new Promise<OfflineProgressSnapshot | null>((resolve, reject) => {
			const tx = db.transaction(STORE_NAME, 'readonly');
			const req = tx.objectStore(STORE_NAME).get('learner');
			req.onsuccess = () => resolve((req.result as OfflineProgressSnapshot | undefined) ?? null);
			req.onerror = () => reject(req.error);
		});
		db.close();
		return res;
	} catch {
		return null;
	}
}
