#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateScenarioCatalog } from '../packages/contracts/src/scenario-validator.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');
const scenariosDir = resolve(rootDir, 'content', 'scenarios');

const suiteFiles = [
	'suites/core-troubleshooting-networking.json',
	'suites/storage-security-sre-dr.json'
];

const scenarios = [];
for (const file of suiteFiles) {
	const raw = JSON.parse(readFileSync(resolve(scenariosDir, file), 'utf8'));
	if (!Array.isArray(raw)) {
		console.error(`Expected array in ${file}`);
		process.exit(1);
	}
	scenarios.push(...raw);
}

const catalog = {
	schemaVersion: '1.0.0',
	catalogVersion: '1.0.0',
	scenarios
};

const result = validateScenarioCatalog(catalog);
if (!result.valid) {
	console.error('Scenario catalog validation FAILED:');
	for (const err of result.errors) {
		console.error(`  - ${err}`);
	}
	process.exit(1);
}

const catalogPath = resolve(scenariosDir, 'catalog.json');
writeFileSync(catalogPath, JSON.stringify(catalog, null, 2) + '\n', 'utf8');
console.log(`OK: Validated scenario catalog v${catalog.catalogVersion} (${result.stats.scenarios} scenarios across all categories).`);
