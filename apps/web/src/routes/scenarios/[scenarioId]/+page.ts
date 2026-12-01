import { error } from '@sveltejs/kit';
import { SCENARIOS, SCENARIOS_BY_ID } from '#lib/data/scenarios.ts';
import type { EntryGenerator, PageLoad } from './$types';

export const entries: EntryGenerator = () => SCENARIOS.map((s) => ({ scenarioId: s.id }));

export const load: PageLoad = ({ params }) => {
	const scenario = SCENARIOS_BY_ID[params.scenarioId];
	if (!scenario) {
		error(404, `Scenario "${params.scenarioId}" not found`);
	}
	return { scenario };
};
