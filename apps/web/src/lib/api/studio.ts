import type { ArchValidationReport, ArchitectureDesign } from '@kea/contracts';
import { getApiBaseUrl } from './labs';

export interface SavedPortfolioDesign {
	design: ArchitectureDesign;
	report: ArchValidationReport;
	source: 'backend' | 'local';
}

const LOCAL_DESIGNS_KEY = 'kea-studio-designs-v1';

export function loadLocalSavedDesigns(): SavedPortfolioDesign[] {
	if (typeof window === 'undefined') return [];
	try {
		const raw = window.localStorage.getItem(LOCAL_DESIGNS_KEY);
		if (!raw) return [];
		return JSON.parse(raw) as SavedPortfolioDesign[];
	} catch {
		return [];
	}
}

export function saveLocalDesign(entry: SavedPortfolioDesign): SavedPortfolioDesign[] {
	const current = loadLocalSavedDesigns().filter((d) => d.design.id !== entry.design.id);
	const updated = [entry, ...current];
	if (typeof window !== 'undefined') {
		window.localStorage.setItem(LOCAL_DESIGNS_KEY, JSON.stringify(updated));
	}
	return updated;
}

export async function saveDesignWithSync(
	design: ArchitectureDesign,
	localReport: ArchValidationReport,
	fetchFn: typeof fetch = fetch,
	baseUrl = getApiBaseUrl()
): Promise<SavedPortfolioDesign> {
	const stamped: ArchitectureDesign = {
		...design,
		updatedAt: new Date().toISOString()
	};
	try {
		const resp = await fetchFn(`${baseUrl}/api/v1/studio/designs`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(stamped)
		});
		if (resp.ok) {
			const data = (await resp.json()) as { design: ArchitectureDesign; report: ArchValidationReport };
			const synced: SavedPortfolioDesign = { design: data.design, report: data.report, source: 'backend' };
			saveLocalDesign(synced);
			return synced;
		}
	} catch {
		// Offline browser mode: save cleanly to local portfolio store
	}
	const localEntry: SavedPortfolioDesign = { design: stamped, report: localReport, source: 'local' };
	saveLocalDesign(localEntry);
	return localEntry;
}
