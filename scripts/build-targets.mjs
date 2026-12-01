#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');
const registryPath = resolve(rootDir, 'config', 'build-targets.json');
const registry = JSON.parse(readFileSync(registryPath, 'utf8'));
const targetMap = new Map(registry.targets.map((t) => [t.id, t]));

const targetArg = (process.argv[2] ?? 'all').toLowerCase();

const winGo = 'C:\\Program Files\\Go\\bin\\go.exe';
const goCmd = process.platform === 'win32' && existsSync(winGo) ? winGo : 'go';

function runPnpm(args) {
	if (process.platform === 'win32') {
		return run('cmd.exe', ['/c', 'pnpm', ...args]);
	}
	return run('pnpm', args);
}

function run(cmd, args, cwd = rootDir) {
	console.log(`> ${cmd} ${args.join(' ')}`);
	const res = spawnSync(cmd, args, {
		cwd,
		stdio: 'inherit'
	});
	if (res.status !== 0) {
		process.exit(res.status ?? 1);
	}
}

function buildWebAndCopy(distDir) {
	runPnpm(['--filter', '@kea/web', 'build']);
	const absDist = resolve(rootDir, distDir);
	rmSync(absDist, { recursive: true, force: true });
	mkdirSync(absDist, { recursive: true });
	cpSync(resolve(rootDir, 'apps', 'web', 'build'), absDist, { recursive: true });
}

function buildGoTarget(modRelDir, binaryBase, distDir) {
	const absDist = resolve(rootDir, distDir);
	mkdirSync(absDist, { recursive: true });
	const ext = process.platform === 'win32' ? '.exe' : '';
	const outRel = `../../${distDir}/${binaryBase}${ext}`;
	run(goCmd, ['-C', modRelDir, 'build', '-trimpath', '-ldflags=-s -w', '-o', outRel, `./cmd/${binaryBase}`]);
}

function buildDesktopTarget(targetId) {
	const target = targetMap.get(targetId);
	if (!target) {
		throw new Error(`Unknown desktop target: ${targetId}`);
	}
	if (target.os && target.os !== process.platform) {
		console.error(
			`Target "${targetId}" requires native runner OS "${target.os}", current host is "${process.platform}".`
		);
		process.exit(1);
	}
	runPnpm(['--filter', '@kea/web', 'build']);
	run('cargo', ['build', '--release', '--manifest-path', 'apps/desktop/src-tauri/Cargo.toml']);

	const ext = process.platform === 'win32' ? '.exe' : '';
	const builtBin = resolve(rootDir, 'apps', 'desktop', 'src-tauri', 'target', 'release', `kea-desktop${ext}`);
	if (!existsSync(builtBin)) {
		console.error(`Expected Tauri release binary missing: ${builtBin}`);
		process.exit(1);
	}
	const absDist = resolve(rootDir, target.distDir);
	mkdirSync(absDist, { recursive: true });
	copyFileSync(builtBin, resolve(absDist, `kea-desktop${ext}`));
}

function stageAndroidAssets() {
	runPnpm(['--filter', '@kea/web', 'build']);
	const dest = resolve(rootDir, 'apps', 'mobile-android', 'app', 'src', 'main', 'assets');
	rmSync(dest, { recursive: true, force: true });
	mkdirSync(dest, { recursive: true });
	cpSync(resolve(rootDir, 'apps', 'web', 'build'), dest, { recursive: true });
}

function buildAndroidTarget() {
	stageAndroidAssets();
	const androidDir = resolve(rootDir, 'apps', 'mobile-android');
	const gradlew = resolve(androidDir, process.platform === 'win32' ? 'gradlew.bat' : 'gradlew');
	const gradleCmd = existsSync(gradlew) ? gradlew : 'gradle';
	const probe = spawnSync(gradleCmd, ['--version'], { cwd: androidDir, stdio: 'pipe' });
	if (probe.status !== 0) {
		console.error(
			'Android target requires Gradle + Android SDK (not found on local host). Run in Android CI job or install Gradle/Android SDK.'
		);
		process.exit(1);
	}
	run(gradleCmd, ['testDebugUnitTest', 'assembleDebug'], androidDir);
	const apkPath = resolve(androidDir, 'app', 'build', 'outputs', 'apk', 'debug', 'app-debug.apk');
	if (!existsSync(apkPath)) {
		console.error(`Expected Android APK missing: ${apkPath}`);
		process.exit(1);
	}
	const target = targetMap.get('android');
	const absDist = resolve(rootDir, target.distDir);
	mkdirSync(absDist, { recursive: true });
	copyFileSync(apkPath, resolve(absDist, 'app-debug.apk'));
}

function resolveHostDesktopId() {
	if (process.platform === 'win32') return 'desktop-windows';
	if (process.platform === 'darwin') return 'desktop-macos';
	return 'desktop-linux';
}

const builders = {
	web: () => buildWebAndCopy(targetMap.get('web').distDir),
	backend: () => buildGoTarget('apps/backend', 'kea-api', targetMap.get('backend').distDir),
	'lab-agent': () => buildGoTarget('apps/lab-agent', 'kea-lab-agent', targetMap.get('lab-agent').distDir),
	desktop: () => buildDesktopTarget(resolveHostDesktopId()),
	'desktop-windows': () => buildDesktopTarget('desktop-windows'),
	'desktop-linux': () => buildDesktopTarget('desktop-linux'),
	'desktop-macos': () => buildDesktopTarget('desktop-macos'),
	'android-assets': () => stageAndroidAssets(),
	android: () => buildAndroidTarget()
};

if (targetArg === 'list') {
	for (const t of registry.targets) {
		console.log(`${t.id}\t${t.runner}\t${t.artifactName}\t${t.distDir}`);
	}
	process.exit(0);
}

if (targetArg === 'all') {
	for (const name of ['web', 'backend', 'lab-agent', resolveHostDesktopId()]) {
		builders[name]();
	}
} else if (builders[targetArg]) {
	builders[targetArg]();
} else {
	const valid = ['all', 'list', 'desktop', 'android-assets', ...registry.targets.map((t) => t.id)];
	console.error(`Unknown target "${targetArg}". Valid: ${valid.join(', ')}`);
	process.exit(1);
}

console.log(`OK: Built target "${targetArg}" cleanly.`);
