import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { generateManifestForDir } from './generate-release-manifest.mjs';

const rootDir = resolve(fileURLToPath(new URL('..', import.meta.url)));

test('config/build-targets.json defines all 7 valid native/web/mobile targets uniquely', () => {
	const registry = JSON.parse(readFileSync(resolve(rootDir, 'config', 'build-targets.json'), 'utf8'));
	const ids = registry.targets.map((t) => t.id);
	assert.deepEqual(ids, [
		'web',
		'backend',
		'lab-agent',
		'desktop-windows',
		'desktop-linux',
		'desktop-macos',
		'android'
	]);
	assert.equal(new Set(ids).size, ids.length);
	for (const target of registry.targets) {
		assert.ok(target.artifactName.startsWith('kea-'));
		assert.ok(target.runner.length > 0);
		assert.ok(Array.isArray(target.outputs) && target.outputs.length > 0);
	}
});

test('generateManifestForDir creates accurate SHA256SUMS.txt and SPDX-2.3 SBOM', () => {
	const dir = mkdtempSync(join(tmpdir(), 'kea-manifest-test-'));
	try {
		const payload = Buffer.from('kea-binary-artifact-v1');
		writeFileSync(join(dir, 'kea-api'), payload);
		mkdirSync(join(dir, 'nested'), { recursive: true });
		writeFileSync(join(dir, 'nested', 'README.txt'), 'notes');

		const res = generateManifestForDir({
			targetId: 'backend',
			artifactName: 'kea-backend',
			version: '0.1.0',
			inputDir: dir
		});

		assert.equal(res.fileCount, 2);
		const expectedDigest = createHash('sha256').update(payload).digest('hex');
		const sums = readFileSync(res.checksumsPath, 'utf8');
		assert.match(sums, new RegExp(`^${expectedDigest}  kea-api$`, 'm'));
		assert.match(sums, /  nested\/README\.txt$/m);

		const sbom = JSON.parse(readFileSync(res.spdxPath, 'utf8'));
		assert.equal(sbom.spdxVersion, 'SPDX-2.3');
		assert.equal(sbom.packages[0].name, 'kea-backend');
		assert.equal(sbom.packages[0].licenseDeclared, 'Apache-2.0');
		assert.equal(sbom.files.length, 2);
		assert.equal(sbom.files[0].checksums[0].checksumValue, expectedDigest);
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});

test('generateManifestForDir fails loudly on empty artifact directories', () => {
	const dir = mkdtempSync(join(tmpdir(), 'kea-empty-test-'));
	try {
		assert.throws(() => {
			generateManifestForDir({
				targetId: 'web',
				artifactName: 'kea-web',
				inputDir: dir
			});
		}, /No artifact files found/);
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});
