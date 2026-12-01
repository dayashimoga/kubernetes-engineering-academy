import { error } from '@sveltejs/kit';
import { SIMULATORS } from '#lib/sim/engines.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = ({ params }) => {
	const sim = SIMULATORS.find((s) => s.id === params.simId);
	if (!sim) {
		error(404, `Simulator "${params.simId}" not found`);
	}
	return {
		sim,
		allSimulators: SIMULATORS
	};
};
