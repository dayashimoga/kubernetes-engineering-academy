#!/usr/bin/env node
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');

function walkFiles(dirPath) {
	const entries = readdirSync(dirPath, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
	const files = [];
	for (const entry of entries) {
		const abs = resolve(dirPath, entry.name);
		if (entry.isDirectory()) {
			files.push(...walkFiles(abs));
		} else if (entry.isFile()) {
			files.push(abs);
		}
	}
	return files;
}

export function sha256File(filePath) {
	const hash = createHash('sha256');
	hash.update(readFileSync(filePath));
	return hash.digest('hex');
}

export function generateManifestForDir({ targetId, artifactName, version = '0.1.0', inputDir, outputDir }) {
	const absIn = resolve(inputDir);
	const absOut = resolve(outputDir ?? inputDir);

	if (!existsSync(absIn) || !statSync(absIn).isDirectory()) {
		throw new Error(`Artifact input directory does not exist: ${absIn}`);
	}

	const allFiles = walkFiles(absIn).filter((file) => {
		const rel = relative(absIn, file).replace(/\\/g, '/');
		return rel !== 'SHA256SUMS.txt' && !rel.endsWith('.spdx.json');
	});

	if (allFiles.length === 0) {
		throw new Error(`No artifact files found in ${absIn}; refusing to generate empty manifest.`);
	}

	mkdirSync(absOut, { recursive: true });

	const checksumLines = [];
	const spdxFiles = [];

	for (const file of allFiles) {
		const rel = relative(absIn, file).replace(/\\/g, '/');
		const digest = sha256File(file);
		checksumLines.push(`${digest}  ${rel}`);
		spdxFiles.push({
			fileName: rel,
			SPDXID: `SPDXRef-File-${createHash('sha256').update(rel).digest('hex').slice(0, 12)}`,
			checksums: [
				{
					algorithm: 'SHA256',
					checksumValue: digest
				}
			],
			licenseConcluded: 'Apache-2.0',
			copyrightText: 'NOASSERTION'
		});
	}

	const checksumsPath = resolve(absOut, 'SHA256SUMS.txt');
	writeFileSync(checksumsPath, `${checksumLines.join('\n')}\n`, 'utf8');

	const spdxDoc = {
		spdxVersion: 'SPDX-2.3',
		dataLicense: 'CC0-1.0',
		SPDXID: 'SPDXRef-DOCUMENT',
		name: `${artifactName}-${version}`,
		documentNamespace: `https://kea.dev/spdx/${artifactName}/${version}`,
		creationInfo: {
			created: new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'),
			creators: ['Organization: Kubernetes Engineering Academy', 'Tool: kea-release-manifest-1.0'],
			licenseListVersion: '3.25'
		},
		packages: [
			{
				name: artifactName,
				SPDXID: `SPDXRef-Package-${targetId}`,
				versionInfo: version,
				downloadLocation: 'https://github.com/dayashimoga/kubernetes-engineering-academy',
				filesAnalyzed: true,
				licenseConcluded: 'Apache-2.0',
				licenseDeclared: 'Apache-2.0',
				copyrightText: 'NOASSERTION',
				hasFiles: spdxFiles.map((f) => f.SPDXID)
			}
		],
		files: spdxFiles,
		relationships: [
			{
				spdxElementId: 'SPDXRef-DOCUMENT',
				relationshipType: 'DESCRIBES',
				relatedSpdxElement: `SPDXRef-Package-${targetId}`
			}
		]
	};

	const spdxPath = resolve(absOut, `${artifactName}.spdx.json`);
	writeFileSync(spdxPath, `${JSON.stringify(spdxDoc, null, 2)}\n`, 'utf8');

	return {
		targetId,
		artifactName,
		fileCount: spdxFiles.length,
		checksumsPath,
		spdxPath
	};
}

function main() {
	const registry = JSON.parse(readFileSync(resolve(rootDir, 'config', 'build-targets.json'), 'utf8'));
	const pkg = JSON.parse(readFileSync(resolve(rootDir, 'package.json'), 'utf8'));
	const targetArg = (process.argv[2] ?? '').toLowerCase();

	if (!targetArg) {
		console.error('Usage: node scripts/generate-release-manifest.mjs <target-id>');
		process.exit(1);
	}

	const target = registry.targets.find((t) => t.id === targetArg);
	if (!target) {
		console.error(`Unknown target "${targetArg}" in config/build-targets.json`);
		process.exit(1);
	}

	const result = generateManifestForDir({
		targetId: target.id,
		artifactName: target.artifactName,
		version: pkg.version ?? '0.1.0',
		inputDir: resolve(rootDir, target.distDir),
		outputDir: resolve(rootDir, target.distDir)
	});

	console.log(
		`OK: Generated SHA256SUMS.txt + ${target.artifactName}.spdx.json for ${result.fileCount} artifact file(s) in ${target.distDir}`
	);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
	main();
}
