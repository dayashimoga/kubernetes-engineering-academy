#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');
const targetArg = (process.argv[2] ?? 'all').toLowerCase();

const winGo = 'C:\\Program Files\\Go\\bin\\go.exe';
const goCmd = process.platform === 'win32' && existsSync(winGo) ? winGo : 'go';

function runPnpm(args) {
	if (process.platform === 'win32') {
		return run('cmd.exe', ['/c', 'pnpm', ...args]);
	}
	return run('pnpm', args);
}

const targets = {
	web: () => runPnpm(['--filter', '@kea/web', 'build']),
	backend: () => {
		mkdirSync(resolve(rootDir, 'dist', 'backend'), { recursive: true });
		const ext = process.platform === 'win32' ? '.exe' : '';
		return run(goCmd, ['-C', 'apps/backend', 'build', '-o', `../../dist/backend/kea-api${ext}`, './cmd/kea-api']);
	},
	'lab-agent': () => {
		mkdirSync(resolve(rootDir, 'dist', 'lab-agent'), { recursive: true });
		const ext = process.platform === 'win32' ? '.exe' : '';
		return run(goCmd, ['-C', 'apps/lab-agent', 'build', '-o', `../../dist/lab-agent/kea-lab-agent${ext}`, './cmd/kea-lab-agent']);
	},
	desktop: () => run('cargo', ['build', '--release', '--manifest-path', 'apps/desktop/src-tauri/Cargo.toml']),
	'android-assets': () => {
		runPnpm(['--filter', '@kea/web', 'build']);
		const dest = resolve(rootDir, 'apps', 'mobile-android', 'app', 'src', 'main', 'assets');
		rmSync(dest, { recursive: true, force: true });
		mkdirSync(dest, { recursive: true });
		cpSync(resolve(rootDir, 'apps', 'web', 'build'), dest, { recursive: true });
	}
};

function run(cmd, args) {
	console.log(`> ${cmd} ${args.join(' ')}`);
	const res = spawnSync(cmd, args, {
		cwd: rootDir,
		stdio: 'inherit'
	});
	if (res.status !== 0) {
		process.exit(res.status ?? 1);
	}
}

if (targetArg === 'all') {
	for (const name of ['web', 'backend', 'lab-agent', 'desktop']) {
		targets[name]();
	}
} else if (targets[targetArg]) {
	targets[targetArg]();
} else {
	console.error(`Unknown target "${targetArg}". Valid: all, web, backend, lab-agent, desktop`);
	process.exit(1);
}
console.log(`OK: Built target "${targetArg}" cleanly.`);
