import type { CurriculumBundle } from './types.ts';

export interface ValidationResult {
	valid: boolean;
	errors: string[];
	stats: {
		tracks: number;
		lessons: number;
	};
}

export function validateCurriculumBundle(bundle: CurriculumBundle | unknown): ValidationResult;
