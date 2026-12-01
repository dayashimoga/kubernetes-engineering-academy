import type { ScenarioCatalog } from './types.js';

export interface ScenarioValidationResult {
	valid: boolean;
	errors: string[];
	stats: { scenarios: number };
}

export function validateScenarioCatalog(catalog: ScenarioCatalog): ScenarioValidationResult;
