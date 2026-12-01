<script lang="ts">
	import { onMount } from 'svelte';
	import {
		AlertTriangle,
		CheckCircle2,
		Play,
		RefreshCw,
		RotateCcw,
		ShieldCheck,
		Trash2,
		XCircle
	} from 'lucide-svelte';
	import {
		LabApiError,
		applySessionManifest,
		createLabSession,
		deleteLabSession,
		fetchCapabilities,
		verifySession,
		type CapabilitiesResponse,
		type LabSession,
		type ProblemDetail,
		type RuntimeKind,
		type VerifyResponse
	} from '#lib/api/labs.ts';
	import LabTerminal from './LabTerminal.svelte';
	import YamlEditor from './YamlEditor.svelte';

	let {
		labId,
		initialYaml,
		filename = 'manifest.yaml',
		hasRealLab = true
	}: {
		labId: string;
		initialYaml: string;
		filename?: string;
		hasRealLab?: boolean;
	} = $props();

	let yamlText = $state('');
	let selectedRuntime = $state<RuntimeKind>('local_kind');
	let capabilities = $state<CapabilitiesResponse | undefined>(undefined);
	let probeError = $state<ProblemDetail | undefined>(undefined);
	let probing = $state(false);

	let session = $state<LabSession | undefined>(undefined);
	let terminalToken = $state<string | undefined>(undefined);
	let busyAction = $state<'provision' | 'apply' | 'verify' | 'teardown' | null>(null);
	let actionError = $state<ProblemDetail | undefined>(undefined);
	let applyOutput = $state<string>('');
	let verifyResult = $state<VerifyResponse | undefined>(undefined);

	$effect(() => {
		yamlText = initialYaml;
		applyOutput = '';
		verifyResult = undefined;
	});

	async function refreshCapabilities() {
		probing = true;
		probeError = undefined;
		try {
			capabilities = await fetchCapabilities();
		} catch (err) {
			if (err instanceof LabApiError) {
				probeError = err.problem;
			}
		} finally {
			probing = false;
		}
	}

	async function handleProvision() {
		busyAction = 'provision';
		actionError = undefined;
		verifyResult = undefined;
		applyOutput = '';
		try {
			const res = await createLabSession(labId, selectedRuntime);
			session = res.session;
			terminalToken = res.terminalToken;
		} catch (err) {
			if (err instanceof LabApiError) {
				actionError = err.problem;
			}
		} finally {
			busyAction = null;
		}
	}

	async function handleApply() {
		if (!session) return;
		busyAction = 'apply';
		actionError = undefined;
		try {
			const res = await applySessionManifest(session.id, yamlText);
			applyOutput = res.output;
		} catch (err) {
			if (err instanceof LabApiError) {
				actionError = err.problem;
			}
		} finally {
			busyAction = null;
		}
	}

	async function handleVerify() {
		if (!session) return;
		busyAction = 'verify';
		actionError = undefined;
		try {
			verifyResult = await verifySession(session.id);
		} catch (err) {
			if (err instanceof LabApiError) {
				actionError = err.problem;
			}
		} finally {
			busyAction = null;
		}
	}

	async function handleTeardown() {
		if (!session) return;
		busyAction = 'teardown';
		actionError = undefined;
		try {
			await deleteLabSession(session.id);
			session = undefined;
			terminalToken = undefined;
			applyOutput = '';
			verifyResult = undefined;
		} catch (err) {
			if (err instanceof LabApiError) {
				actionError = err.problem;
			}
		} finally {
			busyAction = null;
		}
	}

	onMount(() => {
		void refreshCapabilities();
	});

	let activeRuntimeCap = $derived(capabilities?.runtimes[selectedRuntime]);
	let effectiveProblem = $derived(actionError ?? probeError);
</script>

<section
	aria-label="Real Kubernetes Lab Workspace"
	class="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-5"
>
	<!-- Header & Runtime Capability Bar -->
	<div class="flex flex-wrap items-center justify-between gap-3">
		<div>
			<div class="flex flex-wrap items-center gap-2">
				<span class="rounded-full bg-[var(--accent-subtle)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--accent-primary)]">
					{hasRealLab ? 'Real Kubernetes Lab Execution' : 'YAML Sandbox & Optional Real Lab'}
				</span>
				<span class="rounded-full border border-[var(--border-subtle)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--text-secondary)]">
					Strict Non-Fallback • Podman Cap {capabilities?.podmanMaxGb ?? 30} GB
				</span>
			</div>
			<h2 class="mt-2 text-base font-bold text-[var(--text-primary)]">
				Interactive YAML &amp; Cluster Terminal ({filename})
			</h2>
		</div>

		<div class="flex flex-wrap items-center gap-2">
			<label class="sr-only" for="kea-runtime-select">Select lab runtime</label>
			<select
				id="kea-runtime-select"
				bind:value={selectedRuntime}
				disabled={Boolean(session)}
				class="min-h-[40px] rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-xs font-semibold text-[var(--text-primary)]"
			>
				<option value="local_kind">Local Podman + kind (Single Node)</option>
				<option value="remote">Remote Isolated MicroVM</option>
			</select>

			<button
				type="button"
				onclick={refreshCapabilities}
				disabled={probing}
				class="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
			>
				<RefreshCw class="h-3.5 w-3.5 {probing ? 'animate-spin' : ''}" aria-hidden="true" />
				<span>Probe Runtime</span>
			</button>

			{#if !session}
				<button
					type="button"
					onclick={handleProvision}
					disabled={busyAction !== null}
					class="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-4 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-60"
				>
					<Play class="h-3.5 w-3.5" aria-hidden="true" />
					<span>{busyAction === 'provision' ? 'Provisioning Cluster…' : 'Provision Real Cluster'}</span>
				</button>
			{:else}
				<button
					type="button"
					onclick={handleTeardown}
					disabled={busyAction !== null}
					class="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[var(--status-danger)]/40 bg-[var(--status-danger)]/10 px-3 text-xs font-semibold text-[var(--status-danger)]"
				>
					<Trash2 class="h-3.5 w-3.5" aria-hidden="true" />
					<span>{busyAction === 'teardown' ? 'Deleting…' : 'Teardown Cluster'}</span>
				</button>
			{/if}
		</div>
	</div>

	<!-- Honest Diagnostic Banner when Backend or Runtime is Offline -->
	{#if effectiveProblem}
		<div
			role="alert"
			class="rounded-xl border border-[var(--status-warning)]/40 bg-[var(--status-warning)]/10 p-4 text-xs"
		>
			<div class="flex items-start gap-2.5">
				<AlertTriangle class="mt-0.5 h-4 w-4 shrink-0 text-[var(--status-warning)]" aria-hidden="true" />
				<div class="space-y-1 min-w-0">
					<p class="font-bold text-[var(--text-primary)]">
						{effectiveProblem.title} ({effectiveProblem.code ?? effectiveProblem.status})
					</p>
					<p class="text-[var(--text-secondary)]">{effectiveProblem.detail}</p>
					{#if effectiveProblem.remediation}
						<pre
							class="mt-2 whitespace-pre-wrap break-words rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-[11px] text-[var(--text-primary)]"
						>{effectiveProblem.remediation}</pre>
					{/if}
				</div>
			</div>
		</div>
	{:else if capabilities && activeRuntimeCap && !activeRuntimeCap.available}
		<div
			role="status"
			class="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-xs text-[var(--text-secondary)]"
		>
			<span class="font-semibold text-[var(--text-primary)]">Runtime Status ({selectedRuntime}):</span>
			{activeRuntimeCap.reason ?? 'Not currently ready.'}
		</div>
	{/if}

	<!-- Active Session Info Bar -->
	{#if session}
		<div class="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--status-success)]/35 bg-[var(--status-success)]/10 px-4 py-2.5 text-xs">
			<div class="flex flex-wrap items-center gap-3">
				<span class="font-bold text-[var(--status-success)]">Cluster Ready: {session.clusterName}</span>
				<span class="text-[var(--text-secondary)]">Namespace: <code>{session.namespace}</code> (PSS restricted)</span>
			</div>
			<span class="font-mono text-[11px] text-[var(--text-secondary)]">30m idle TTL</span>
		</div>
	{/if}

	<!-- Split Editor + Terminal Grid -->
	<div class="grid gap-4 xl:grid-cols-2">
		<div class="space-y-3">
			<div class="flex flex-wrap items-center justify-between gap-2">
				<span class="font-mono text-xs font-semibold text-[var(--text-secondary)]">{filename}</span>
				<div class="flex flex-wrap items-center gap-2">
					<button
						type="button"
						onclick={() => (yamlText = initialYaml)}
						class="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 text-xs font-semibold text-[var(--text-primary)]"
					>
						<RotateCcw class="h-3.5 w-3.5" aria-hidden="true" />
						<span>Reset YAML</span>
					</button>
					<button
						type="button"
						onclick={handleApply}
						disabled={!session || busyAction !== null}
						class="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-[var(--accent-primary)] px-3 text-xs font-semibold text-[var(--accent-fg)] disabled:opacity-50"
					>
						<span>{busyAction === 'apply' ? 'Applying…' : 'Apply to Cluster'}</span>
					</button>
					<button
						type="button"
						onclick={handleVerify}
						disabled={!session || busyAction !== null}
						class="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-xs font-semibold text-[var(--text-primary)] disabled:opacity-50"
					>
						<ShieldCheck class="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
						<span>{busyAction === 'verify' ? 'Verifying…' : 'Verify State'}</span>
					</button>
				</div>
			</div>

			<YamlEditor bind:value={yamlText} label={`YAML manifest editor for ${filename}`} />

			{#if applyOutput}
				<pre
					class="whitespace-pre-wrap break-words rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 font-mono text-xs text-[var(--text-primary)]"
				>{applyOutput}</pre>
			{/if}
		</div>

		<LabTerminal
			sessionId={session?.id}
			{terminalToken}
			offlineReason={effectiveProblem?.detail ?? activeRuntimeCap?.reason}
			remediation={effectiveProblem?.remediation}
		/>
	</div>

	{#if verifyResult}
		<div class="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4">
			<div class="flex items-center gap-2 text-sm font-bold">
				{#if verifyResult.passed}
					<CheckCircle2 class="h-4 w-4 text-[var(--status-success)]" aria-hidden="true" />
					<span class="text-[var(--status-success)]">Cluster Verification Passed</span>
				{:else}
					<XCircle class="h-4 w-4 text-[var(--status-danger)]" aria-hidden="true" />
					<span class="text-[var(--status-danger)]">Verification Incomplete</span>
				{/if}
			</div>
			<ul class="mt-3 space-y-2 text-xs">
				{#each verifyResult.checks as chk}
					<li class="flex items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2">
						<span class="font-semibold text-[var(--text-primary)]">{chk.name}</span>
						<span class={chk.passed ? 'text-[var(--status-success)]' : 'text-[var(--status-danger)]'}>
							{chk.detail}
						</span>
					</li>
				{/each}
			</ul>
		</div>
	{/if}
</section>
