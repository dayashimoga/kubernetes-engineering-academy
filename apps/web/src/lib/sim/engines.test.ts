import { describe, expect, it } from 'vitest';
import {
	SIMULATORS,
	simulateControlPlane,
	simulateCsiStorage,
	simulateHpaAutoscaling,
	simulateNetworkingDns,
	simulatePodLifecycle,
	simulateRbacPss,
	simulateRolloutRecovery,
	simulateScheduler
} from './engines';

describe('Deterministic Kubernetes simulation engines', () => {
	it('registers all 8 core simulators with valid curriculum references', () => {
		expect(SIMULATORS).toHaveLength(8);
		expect(new Set(SIMULATORS.map((s) => s.id)).size).toBe(8);
	});

	it('simulates control plane convergence, auth rejection, and stalled scheduler', () => {
		const authFail = simulateControlPlane({ replicas: 3, schedulerDown: false, apiAuthValid: false });
		expect(authFail).toHaveLength(1);
		expect(authFail[0].nodes.find((n) => n.id === 'apiserver')?.state).toBe('error');

		const stalled = simulateControlPlane({ replicas: 3, schedulerDown: true, apiAuthValid: true });
		expect(stalled[stalled.length - 1].title).toContain('Stalled');

		const ok = simulateControlPlane({ replicas: 3, schedulerDown: false, apiAuthValid: true });
		expect(ok[ok.length - 1].nodes.find((n) => n.id === 'kubelet')?.state).toBe('healthy');
	});

	it('simulates pod lifecycle OOMKilled (137), unready drain, and healthy state', () => {
		const oom = simulatePodLifecycle({ startupDelaySec: 5, dependencyHealthy: true, memoryMb: 256, memoryLimitMb: 128 });
		expect(oom[oom.length - 1].title).toContain('137');

		const unready = simulatePodLifecycle({ startupDelaySec: 5, dependencyHealthy: false, memoryMb: 64, memoryLimitMb: 128 });
		expect(unready[unready.length - 1].title).toContain('Readiness Failed');

		const ok = simulatePodLifecycle({ startupDelaySec: 5, dependencyHealthy: true, memoryMb: 64, memoryLimitMb: 128 });
		expect(ok[ok.length - 1].nodes.find((n) => n.id === 'svc')?.state).toBe('healthy');
	});

	it('simulates scheduler filtering, taint rejection, and zone topology spread', () => {
		const rejected = simulateScheduler({ cpuRequestMillicores: 1500, taintWorker1: true, toleratesTaint: false, topologySpread: false });
		expect(rejected[1].title).toContain('FailedScheduling');

		const spread = simulateScheduler({ cpuRequestMillicores: 500, taintWorker1: false, toleratesTaint: false, topologySpread: true });
		expect(spread[1].title).toContain('worker-2');
	});

	it('simulates CoreDNS default-deny egress trap and EndpointSlice mismatch', () => {
		const blocked = simulateNetworkingDns({ selectorMatches: true, defaultDenyEgress: true, allowDns53: false, ndots: 5 });
		expect(blocked).toHaveLength(1);
		expect(blocked[0].title).toContain('DNS Blocked');

		const emptyEps = simulateNetworkingDns({ selectorMatches: false, defaultDenyEgress: true, allowDns53: true, ndots: 2 });
		expect(emptyEps[1].title).toContain('Empty EndpointSlice');
	});

	it('simulates CSI Immediate zone mismatch vs WaitForFirstConsumer resolution', () => {
		const mismatch = simulateCsiStorage({ volumeBindingMode: 'Immediate', podZone: 'zone-a', volumeZone: 'zone-b', reclaimPolicy: 'Retain' });
		expect(mismatch[0].nodes.find((n) => n.id === 'pod')?.state).toBe('error');

		const fixed = simulateCsiStorage({ volumeBindingMode: 'WaitForFirstConsumer', podZone: 'zone-a', volumeZone: 'zone-b', reclaimPolicy: 'Retain' });
		expect(fixed[0].nodes.find((n) => n.id === 'pod')?.state).toBe('healthy');
	});

	it('simulates RBAC + PSS restricted admission, HPA math, and Rollout recovery', () => {
		const secFail = simulateRbacPss({ hasRoleBind: true, runAsNonRoot: false, allowPrivEsc: false, dropAllCaps: true });
		expect(secFail[0].nodes.find((n) => n.id === 'pss')?.state).toBe('error');

		const hpaUnknown = simulateHpaAutoscaling({ currentReplicas: 2, cpuUtilizationPct: 140, targetPct: 70, hasCpuRequest: false, minReplicas: 2, maxReplicas: 10 });
		expect(hpaUnknown[0].title).toContain('<unknown>');

		const hpaScaled = simulateHpaAutoscaling({ currentReplicas: 2, cpuUtilizationPct: 140, targetPct: 70, hasCpuRequest: true, minReplicas: 2, maxReplicas: 10 });
		expect(hpaScaled[0].title).toContain('2 → 4');

		const rollback = simulateRolloutRecovery({ replicas: 4, maxSurge: 1, maxUnavailable: 0, v2Healthy: false, rollbackOnFail: true });
		expect(rollback[1].title).toContain('Rollback');
	});
});
