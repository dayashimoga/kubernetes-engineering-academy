import type { ScenarioCatalog, ScenarioCategory, ScenarioDefinition } from '@kea/contracts';
import rawCatalog from '@kea/scenarios/catalog';

const catalog = rawCatalog as unknown as ScenarioCatalog;

export const SCENARIOS: ScenarioDefinition[] = catalog.scenarios;

export const SCENARIOS_BY_ID: Record<string, ScenarioDefinition> = Object.fromEntries(
	SCENARIOS.map((s) => [s.id, s])
);

export const SCENARIO_CATEGORIES: { id: ScenarioCategory; label: string }[] = [
	{ id: 'troubleshooting', label: 'Troubleshooting' },
	{ id: 'networking', label: 'Networking & DNS' },
	{ id: 'storage', label: 'Storage & CSI' },
	{ id: 'security', label: 'Security & RBAC' },
	{ id: 'sre', label: 'SRE & PDBs' },
	{ id: 'performance', label: 'Performance & HPA' },
	{ id: 'dr', label: 'DR & Multi-Cluster' }
];
