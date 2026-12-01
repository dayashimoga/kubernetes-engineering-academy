#!/usr/bin/env node
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');

const errors = [];

const pkg = JSON.parse(readFileSync(resolve(rootDir, 'package.json'), 'utf8'));
if (!pkg.packageManager || !pkg.packageManager.startsWith('pnpm@')) {
	errors.push('package.json: missing "packageManager": "pnpm@..." required by pnpm/action-setup');
}

const registryPath = resolve(rootDir, 'config', 'build-targets.json');
if (!existsSync(registryPath)) {
	errors.push('Missing config/build-targets.json');
	reportAndExit();
}

const registry = JSON.parse(readFileSync(registryPath, 'utf8'));
const targetIds = registry.targets.map((t) => t.id);

const workflowDir = resolve(rootDir, '.github', 'workflows');
if (!existsSync(workflowDir)) {
	errors.push('Missing .github/workflows directory');
	reportAndExit();
}

const workflowFiles = readdirSync(workflowDir).filter((f) => f.endsWith('.yml') || f.endsWith('.yaml'));
if (workflowFiles.length === 0) {
	errors.push('No GitHub Actions workflow files found');
}

const combinedWorkflowText = [];

for (const wf of workflowFiles) {
	const abs = resolve(workflowDir, wf);
	const raw = readFileSync(abs, 'utf8');
	combinedWorkflowText.push(raw);

	if (/continue-on-error:\s*true/i.test(raw)) {
		errors.push(`${wf}: forbidden 'continue-on-error: true' detected`);
	}
	if (!/^permissions:\s*$/m.test(raw)) {
		errors.push(`${wf}: missing top-level least-privilege 'permissions:' block`);
	}

	const usesMatches = [...raw.matchAll(/uses:\s*([^\s#]+)/g)];
	for (const match of usesMatches) {
		const ref = match[1];
		if (ref.startsWith('./.github/workflows/')) {
			continue;
		}
		if (!/^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+(?:\/[a-zA-Z0-9_.-]+)*@[0-9a-f]{40}$/.test(ref)) {
			errors.push(`${wf}: unpinned action reference "${ref}" (must use 40-char commit SHA)`);
		}
	}

	if (wf === 'ci.yml' || wf === 'release.yml') {
		if (!/^concurrency:\s*$/m.test(raw)) {
			errors.push(`${wf}: missing 'concurrency:' block`);
		}
		for (const id of ['all', ...targetIds]) {
			if (!new RegExp(`^\\s*-\\s*${id}\\s*$`, 'm').test(raw)) {
				errors.push(`${wf}: workflow_dispatch application selector missing "${id}"`);
			}
		}
	}
}

const allWorkflows = combinedWorkflowText.join('\n');
for (const target of registry.targets) {
	if (!new RegExp(`name:\\s*${target.artifactName}\\b`).test(allWorkflows)) {
		errors.push(`No workflow uploads standalone artifact "${target.artifactName}"`);
	}
}

const containerfiles = [
	'apps/backend/Containerfile',
	'apps/lab-agent/Containerfile',
	'apps/web/Containerfile'
];
for (const cf of containerfiles) {
	const abs = resolve(rootDir, cf);
	if (!existsSync(abs)) {
		errors.push(`Missing Containerfile: ${cf}`);
		continue;
	}
	const content = readFileSync(abs, 'utf8');
	if (!/^USER\s+(?!root\b|0\b)\S+/m.test(content)) {
		errors.push(`${cf}: must configure a non-root USER instruction`);
	}
}

function reportAndExit() {
	if (errors.length > 0) {
		for (const err of errors) {
			console.error(`ERROR: ${err}`);
		}
		process.exit(1);
	}
	console.log(
		`OK: Validated ${workflowFiles.length} GitHub Actions workflow(s), ${targetIds.length} canonical build targets, 40-char SHA pinning, and ${containerfiles.length} non-root Containerfiles.`
	);
	process.exit(0);
}

reportAndExit();
