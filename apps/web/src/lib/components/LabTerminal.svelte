<script lang="ts">
	import { onDestroy } from 'svelte';
	import { Terminal as TerminalIcon, WifiOff } from 'lucide-svelte';
	import { terminalWebSocketUrl } from '#lib/api/labs.ts';

	let {
		sessionId,
		terminalToken,
		offlineReason,
		remediation
	}: {
		sessionId?: string;
		terminalToken?: string;
		offlineReason?: string;
		remediation?: string;
	} = $props();

	let termEl: HTMLDivElement | undefined = $state();
	let wsState = $state<'disconnected' | 'connecting' | 'connected' | 'error'>('disconnected');
	let wsError = $state<string>('');

	let termInstance: import('@xterm/xterm').Terminal | undefined;
	let socket: WebSocket | undefined;
	let resizeObserver: ResizeObserver | undefined;

	function cleanup() {
		resizeObserver?.disconnect();
		resizeObserver = undefined;
		if (socket && (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING)) {
			socket.close();
		}
		socket = undefined;
		termInstance?.dispose();
		termInstance = undefined;
	}

	async function connectTerminal(id: string, token: string, host: HTMLDivElement) {
		cleanup();
		wsState = 'connecting';
		wsError = '';

		const [{ Terminal }, { FitAddon }] = await Promise.all([
			import('@xterm/xterm'),
			import('@xterm/addon-fit'),
			import('@xterm/xterm/css/xterm.css')
		]);

		const term = new Terminal({
			cursorBlink: true,
			fontSize: 13,
			fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
			theme: {
				background: '#090d16',
				foreground: '#e2e8f0',
				cursor: '#38bdf8'
			}
		});
		const fitAddon = new FitAddon();
		term.loadAddon(fitAddon);
		term.open(host);
		fitAddon.fit();
		termInstance = term;

		const url = terminalWebSocketUrl(id, token);
		const ws = new WebSocket(url);
		socket = ws;

		ws.onopen = () => {
			wsState = 'connected';
			fitAddon.fit();
			ws.send(JSON.stringify({ type: 'resize', cols: term.cols, rows: term.rows }));
		};

		ws.onmessage = (event) => {
			if (typeof event.data === 'string') {
				term.write(event.data);
			}
		};

		ws.onerror = () => {
			wsState = 'error';
			wsError = 'WebSocket terminal connection error.';
		};

		ws.onclose = (ev) => {
			if (wsState === 'connected') {
				wsState = 'disconnected';
				term.writeln(`\r\n[Session closed: code=${ev.code}]`);
			}
		};

		term.onData((data) => {
			if (ws.readyState === WebSocket.OPEN) {
				ws.send(data);
			}
		});

		resizeObserver = new ResizeObserver(() => {
			fitAddon.fit();
			if (ws.readyState === WebSocket.OPEN) {
				ws.send(JSON.stringify({ type: 'resize', cols: term.cols, rows: term.rows }));
			}
		});
		resizeObserver.observe(host);
	}

	$effect(() => {
		if (sessionId && terminalToken && termEl) {
			void connectTerminal(sessionId, terminalToken, termEl);
		} else {
			cleanup();
			wsState = 'disconnected';
		}
	});

	onDestroy(cleanup);
</script>

<div class="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] overflow-hidden">
	<div class="flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs">
		<div class="flex items-center gap-2 font-semibold text-[var(--text-primary)]">
			<TerminalIcon class="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
			<span>Cluster Terminal (Real Execution Only)</span>
		</div>
		<span
			class="rounded-full px-2 py-0.5 text-[11px] font-semibold {wsState === 'connected'
				? 'bg-[var(--status-success)]/15 text-[var(--status-success)]'
				: 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'}"
		>
			{wsState === 'connected' ? 'PTY Attached' : wsState === 'connecting' ? 'Connecting…' : 'Offline'}
		</span>
	</div>

	{#if sessionId && terminalToken}
		<div bind:this={termEl} class="h-72 w-full bg-[#090d16] p-2" aria-label="Interactive Kubernetes lab terminal"></div>
		{#if wsError}
			<p role="alert" class="border-t border-[var(--status-danger)]/30 bg-[var(--status-danger)]/10 px-3 py-2 text-xs text-[var(--status-danger)]">
				{wsError}
			</p>
		{/if}
	{:else}
		<div class="flex h-72 flex-col items-center justify-center p-6 text-center">
			<WifiOff class="h-7 w-7 text-[var(--text-muted)]" aria-hidden="true" />
			<p class="mt-2 text-sm font-semibold text-[var(--text-primary)]">
				No Active Ephemeral Cluster Attached
			</p>
			<p class="mt-1 max-w-md text-xs text-[var(--text-secondary)]">
				{offlineReason ?? 'Provision a real local kind or remote cluster above to attach xterm.js PTY. KEA never simulates fake kubectl output.'}
			</p>
			{#if remediation}
				<pre
					class="mt-3 max-w-full whitespace-pre-wrap break-words rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 font-mono text-[11px] text-[var(--text-primary)]"
				>{remediation}</pre>
			{/if}
		</div>
	{/if}
</div>
