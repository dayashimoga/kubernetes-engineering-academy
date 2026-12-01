#!/usr/bin/env node
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { validateCurriculumBundle } from '../packages/contracts/src/validator.mjs';

const ROOT = process.cwd();
const V1_DIR = join(ROOT, 'content', 'curriculum', 'v1');
const MANIFEST_PATH = join(V1_DIR, 'manifest.json');
const BUNDLE_PATH = join(V1_DIR, 'bundle.json');

const writeMode = process.argv.includes('--write');

if (!existsSync(MANIFEST_PATH)) {
	console.error(`Missing curriculum manifest: ${MANIFEST_PATH}`);
	process.exit(1);
}

const manifest = JSON.parse(readFileSync(MANIFEST_PATH, 'utf8'));
const tracks = [];
const lessons = {};

for (const relPath of manifest.trackFiles ?? []) {
	const fullPath = join(V1_DIR, relPath);
	if (!existsSync(fullPath)) {
		console.error(`Missing track file: ${fullPath}`);
		process.exit(1);
	}
	const raw = JSON.parse(readFileSync(fullPath, 'utf8'));
	if (!raw.track || !Array.isArray(raw.lessons)) {
		console.error(`Track file ${relPath} must export { track, lessons[] }`);
		process.exit(1);
	}
	tracks.push(raw.track);
	for (const lesson of raw.lessons) {
		if (lessons[lesson.id]) {
			console.error(`Duplicate lesson id "${lesson.id}" across track files`);
			process.exit(1);
		}
		lessons[lesson.id] = lesson;
	}
}

const bundle = {
	schemaVersion: manifest.schemaVersion,
	curriculumVersion: manifest.curriculumVersion,
	defaultKubernetesVersion: manifest.defaultKubernetesVersion,
	tracks,
	lessons
};

const result = validateCurriculumBundle(bundle);
if (!result.valid) {
	console.error('Curriculum validation FAILED:');
	for (const err of result.errors) {
		console.error(` - ${err}`);
	}
	process.exit(1);
}

const serialized = `${JSON.stringify(bundle, null, 2)}\n`;
if (writeMode) {
	writeFileSync(BUNDLE_PATH, serialized, 'utf8');
	console.log(`Wrote ${BUNDLE_PATH}`);
} else {
	if (!existsSync(BUNDLE_PATH) || readFileSync(BUNDLE_PATH, 'utf8').replace(/\r\n/g, '\n') !== serialized) {
		console.error('content/curriculum/v1/bundle.json is out of sync. Run: node scripts/validate-curriculum.mjs --write');
		process.exit(1);
	}
}

console.log(
	`OK: Validated curriculum v${bundle.curriculumVersion} (${result.stats.tracks} tracks, ${result.stats.lessons} lessons, all DAGs & YAML manifests valid).`
);
