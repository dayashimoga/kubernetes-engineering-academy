import type { SimFrame, SimulatorMeta } from './types';

export const SIMULATORS: SimulatorMeta[] = [
	{
		id: 'control-plane',
		title: 'Control Plane & Declarative Reconciliation',
		subtitle: 'Trace API Server AuthN/AuthZ, etcd Raft writes, Controller watches, Scheduler binding & Kubelet CRI.',
		category: 'Control Plane',
		trackCode: 'T2',
		lessonId: 'l2-control-plane-reconciliation'
	},
	{
		id: 'pod-lifecycle',
		title: 'Pod Lifecycle, Probes & OOM Recovery',
		subtitle: 'Simulate startupProbe, readinessProbe vs livenessProbe, and cgroup memory.max OOMKilled exits.',
		category: 'Workloads',
		trackCode: 'T3',
		lessonId: 'l3-pod-lifecycle-probes'
	},
	{
		id: 'scheduler',
		title: 'kube-scheduler Filter & Score Pipeline',
		subtitle: 'Test CPU requests, NoSchedule taints, tolerations, and multi-zone topology spread constraints.',
		category: 'Scheduling',
		trackCode: 'T3',
		lessonId: 'l3-scheduler-taints-affinity'
	},
	{
		id: 'networking-dns',
		title: 'CoreDNS (ndots), Services & NetworkPolicy',
		subtitle: 'Trace UDP/53 resolution, EndpointSlice VIP DNAT, selector mismatches, and default-deny egress traps.',
		category: 'Networking',
		trackCode: 'T4',
		lessonId: 'l4-service-coredns-flow'
	},
	{
		id: 'csi-storage',
		title: 'Dynamic CSI Provisioning & PVC Binding',
		subtitle: 'Compare Immediate vs WaitForFirstConsumer zonal scheduling and PV reclaim policies.',
		category: 'Storage',
		trackCode: 'T5',
		lessonId: 'l5-csi-pvc-binding'
	},
	{
		id: 'rbac-pss',
		title: 'RBAC Least Privilege & PSS Restricted Gate',
		subtitle: 'Evaluate ServiceAccount RoleBindings and Pod Security Admission enforcement.',
		category: 'Security',
		trackCode: 'T7',
		lessonId: 'l7-rbac-pss-restricted'
	},
	{
		id: 'hpa-autoscaling',
		title: 'HPA v2 Autoscaling & Metrics Loop',
		subtitle: 'Calculate exact desiredReplicas from CPU utilization and observe missing-request failures.',
		category: 'Scaling & SRE',
		trackCode: 'T8',
		lessonId: 'l8-hpa-pdb-resilience'
	},
	{
		id: 'rollout-recovery',
		title: 'Deployment RollingUpdate & Failure Recovery',
		subtitle: 'Step through maxSurge/maxUnavailable replica transitions and automated rollback on broken probes.',
		category: 'Scaling & SRE',
		trackCode: 'T3',
		lessonId: 'l3-deployment-rollouts'
	}
];

export function simulateControlPlane(params: {
	replicas: number;
	schedulerDown: boolean;
	apiAuthValid: boolean;
}): SimFrame[] {
	const replicas = Math.max(1, Math.min(6, Math.round(params.replicas)));
	if (!params.apiAuthValid) {
		return [
			{
				id: 'cp-auth-fail',
				title: '1. API Server Rejects Request (401/403)',
				summary: 'kubectl apply fails AuthN/AuthZ at kube-apiserver before reaching etcd or any controller.',
				nodes: [
					{ id: 'kubectl', label: 'kubectl apply', role: 'Client CLI', state: 'warning', x: 20, y: 120 },
					{ id: 'apiserver', label: 'kube-apiserver', role: 'AuthN / RBAC Failed', state: 'error', x: 260, y: 120 },
					{ id: 'etcd', label: 'etcd', role: 'Untouched', state: 'idle', x: 520, y: 40 },
					{ id: 'ctrl', label: 'Controller Manager', role: 'No Watch Event', state: 'idle', x: 520, y: 200 }
				],
				edges: [
					{ id: 'e1', source: 'kubectl', target: 'apiserver', label: '403 Forbidden', state: 'error', animated: true }
				],
				eventLog: ['[kube-apiserver] Rejected Deployment create: User lacks apps/deployments create RBAC permission']
			}
		];
	}

	const frames: SimFrame[] = [
		{
			id: 'cp-1',
			title: '1. Persist Desired State to etcd',
			summary: `kube-apiserver validates Deployment (replicas: ${replicas}) and commits desired state to etcd Raft quorum.`,
			nodes: [
				{ id: 'kubectl', label: 'kubectl apply', role: 'Client CLI', state: 'healthy', x: 20, y: 120 },
				{ id: 'apiserver', label: 'kube-apiserver', role: 'Admitted + Validated', state: 'active', x: 250, y: 120 },
				{ id: 'etcd', label: 'etcd Quorum', role: `Saved replicas=${replicas}`, state: 'healthy', x: 500, y: 30 },
				{ id: 'ctrl', label: 'Controller Manager', role: 'Watching API', state: 'idle', x: 500, y: 140 },
				{ id: 'sched', label: 'kube-scheduler', role: params.schedulerDown ? 'CrashLoop / Down' : 'Watching API', state: params.schedulerDown ? 'error' : 'idle', x: 500, y: 250 },
				{ id: 'kubelet', label: 'Kubelet (Node)', role: 'Idle', state: 'idle', x: 750, y: 140 }
			],
			edges: [
				{ id: 'e1', source: 'kubectl', target: 'apiserver', label: 'HTTPS POST', state: 'healthy', animated: true },
				{ id: 'e2', source: 'apiserver', target: 'etcd', label: 'gRPC Put', state: 'active', animated: true }
			],
			eventLog: [`[apiserver] Deployment web-api persisted to etcd (replicas=${replicas})`]
		},
		{
			id: 'cp-2',
			title: '2. ReplicaSet Controller Creates Pending Pods',
			summary: `Controller Manager observes Deployment watch event and creates ${replicas} unscheduled Pod objects.`,
			nodes: [
				{ id: 'kubectl', label: 'kubectl apply', role: 'Done', state: 'healthy', x: 20, y: 120 },
				{ id: 'apiserver', label: 'kube-apiserver', role: 'Watch Fan-Out', state: 'active', x: 250, y: 120 },
				{ id: 'etcd', label: 'etcd Quorum', role: `${replicas} Pending Pods`, state: 'healthy', x: 500, y: 30 },
				{ id: 'ctrl', label: 'Controller Manager', role: `Created ${replicas} Pods`, state: 'healthy', x: 500, y: 140 },
				{ id: 'sched', label: 'kube-scheduler', role: params.schedulerDown ? 'Unavailable' : 'Evaluating Nodes', state: params.schedulerDown ? 'error' : 'active', x: 500, y: 250 },
				{ id: 'kubelet', label: 'Kubelet (Node)', role: 'Waiting spec.nodeName', state: 'idle', x: 750, y: 140 }
			],
			edges: [
				{ id: 'e3', source: 'apiserver', target: 'ctrl', label: 'Watch Event', state: 'healthy', animated: true },
				{ id: 'e4', source: 'ctrl', target: 'apiserver', label: `Create ${replicas} Pods`, state: 'active', animated: true }
			],
			eventLog: [`[replicaset-controller] SuccessfulCreate: created ${replicas} Pods with empty spec.nodeName`]
		}
	];

	if (params.schedulerDown) {
		frames.push({
			id: 'cp-3-stalled',
			title: '3. Stalled in Pending (Scheduler Unavailable)',
			summary: 'Because kube-scheduler is down, spec.nodeName stays empty and Kubelet never starts containers.',
			nodes: [
				{ id: 'kubectl', label: 'kubectl apply', role: 'Done', state: 'healthy', x: 20, y: 120 },
				{ id: 'apiserver', label: 'kube-apiserver', role: 'Healthy', state: 'healthy', x: 250, y: 120 },
				{ id: 'etcd', label: 'etcd Quorum', role: `${replicas} Pods Pending`, state: 'warning', x: 500, y: 30 },
				{ id: 'ctrl', label: 'Controller Manager', role: 'Reconciled', state: 'healthy', x: 500, y: 140 },
				{ id: 'sched', label: 'kube-scheduler', role: 'DOWN — No Binding', state: 'error', x: 500, y: 250 },
				{ id: 'kubelet', label: 'Kubelet (Node)', role: '0 Bound Pods', state: 'warning', x: 750, y: 140 }
			],
			edges: [
				{ id: 'e5', source: 'apiserver', target: 'sched', label: 'Unwatched Queue', state: 'error' }
			],
			eventLog: ['[diagnose] Pods remain Pending with zero FailedScheduling events because kube-scheduler is offline']
		});
	} else {
		frames.push({
			id: 'cp-3-converged',
			title: '3. Scheduler Binds Nodes & Kubelet Starts Containers',
			summary: `kube-scheduler binds all ${replicas} Pods; Kubelets watch bound Pods and launch containers via CRI.`,
			nodes: [
				{ id: 'kubectl', label: 'kubectl apply', role: 'Done', state: 'healthy', x: 20, y: 120 },
				{ id: 'apiserver', label: 'kube-apiserver', role: 'Status Updated', state: 'healthy', x: 250, y: 120 },
				{ id: 'etcd', label: 'etcd Quorum', role: `${replicas}/${replicas} Running`, state: 'healthy', x: 500, y: 30 },
				{ id: 'ctrl', label: 'Controller Manager', role: 'Desired == Observed', state: 'healthy', x: 500, y: 140 },
				{ id: 'sched', label: 'kube-scheduler', role: 'Bound spec.nodeName', state: 'healthy', x: 500, y: 250 },
				{ id: 'kubelet', label: 'Kubelet (Node)', role: `${replicas} Running via CRI`, state: 'healthy', x: 750, y: 140 }
			],
			edges: [
				{ id: 'e5', source: 'sched', target: 'apiserver', label: 'Bind Pod', state: 'healthy', animated: true },
				{ id: 'e6', source: 'apiserver', target: 'kubelet', label: 'Watch Bound Pod', state: 'healthy', animated: true }
			],
			eventLog: [
				`[kube-scheduler] Successfully assigned ${replicas} Pods to worker nodes`,
				`[kubelet] Started container api; Desired state converged (${replicas}/${replicas} Ready)`
			]
		});
	}

	return frames;
}

export function simulatePodLifecycle(params: {
	startupDelaySec: number;
	dependencyHealthy: boolean;
	memoryMb: number;
	memoryLimitMb: number;
}): SimFrame[] {
	const oom = params.memoryMb > params.memoryLimitMb;
	const frames: SimFrame[] = [
		{
			id: 'pod-start',
			title: `1. Startup Gate (${params.startupDelaySec}s)`,
			summary: 'startupProbe suppresses readiness and liveness probes until the application completes initialization.',
			nodes: [
				{ id: 'sandbox', label: 'Pod Sandbox (pause)', role: 'NET/IPC Ready', state: 'healthy', x: 40, y: 110 },
				{ id: 'startup', label: 'startupProbe', role: `Warming (${params.startupDelaySec}s)`, state: 'active', x: 300, y: 110 },
				{ id: 'svc', label: 'Service EndpointSlice', role: 'Pod NotReady yet', state: 'idle', x: 560, y: 110 }
			],
			edges: [{ id: 'e1', source: 'sandbox', target: 'startup', label: 'Container Started', state: 'active', animated: true }],
			eventLog: [`[kubelet] Container initialized; startupProbe passed after ${params.startupDelaySec}s`]
		}
	];

	if (oom) {
		frames.push({
			id: 'pod-oom',
			title: '2. OOMKilled (Exit Code 137)',
			summary: `Memory usage (${params.memoryMb}Mi) exceeded cgroup memory.max (${params.memoryLimitMb}Mi). Kernel SIGKILLs process; kubelet enters CrashLoopBackOff.`,
			nodes: [
				{ id: 'sandbox', label: 'Pod Sandbox', role: 'Container Terminated', state: 'warning', x: 40, y: 110 },
				{ id: 'cgroup', label: 'cgroups v2 memory.max', role: `${params.memoryMb}Mi > ${params.memoryLimitMb}Mi`, state: 'error', x: 300, y: 110 },
				{ id: 'svc', label: 'Service EndpointSlice', role: 'Endpoint Removed', state: 'warning', x: 560, y: 110 }
			],
			edges: [{ id: 'e2', source: 'sandbox', target: 'cgroup', label: 'SIGKILL (137)', state: 'error', animated: true }],
			eventLog: [
				`[kernel] Memory cgroup out of memory: Killed process (usage ${params.memoryMb}Mi > limit ${params.memoryLimitMb}Mi)`,
				'[kubelet] Back-off restarting failed container api (CrashLoopBackOff)'
			]
		});
		return frames;
	}

	if (!params.dependencyHealthy) {
		frames.push({
			id: 'pod-unready',
			title: '2. Readiness Failed — Traffic Safely Drained',
			summary: 'Because readinessProbe failed while livenessProbe stays healthy, Pod IP is removed from EndpointSlice WITHOUT restarting the container.',
			nodes: [
				{ id: 'pod', label: 'App Container', role: 'Running (NotReady)', state: 'warning', x: 40, y: 110 },
				{ id: 'probe', label: 'readinessProbe (/readyz)', role: 'HTTP 503 (DB Down)', state: 'error', x: 300, y: 40 },
				{ id: 'live', label: 'livenessProbe (/healthz)', role: 'HTTP 200 (Alive)', state: 'healthy', x: 300, y: 190 },
				{ id: 'svc', label: 'Service EndpointSlice', role: 'Traffic Blocked Safely', state: 'warning', x: 560, y: 110 }
			],
			edges: [
				{ id: 'e2', source: 'pod', target: 'probe', label: '503', state: 'error', animated: true },
				{ id: 'e3', source: 'pod', target: 'live', label: '200', state: 'healthy' }
			],
			eventLog: ['[kubelet] Readiness probe failed: Pod removed from Service EndpointSlice without restart']
		});
	} else {
		frames.push({
			id: 'pod-ready',
			title: '2. Running & Ready in EndpointSlice',
			summary: `Memory (${params.memoryMb}Mi <= ${params.memoryLimitMb}Mi) and both probes pass; Pod receives live Service traffic.`,
			nodes: [
				{ id: 'pod', label: 'App Container', role: `${params.memoryMb}Mi / ${params.memoryLimitMb}Mi`, state: 'healthy', x: 40, y: 110 },
				{ id: 'probe', label: 'Readiness & Liveness', role: 'HTTP 200 OK', state: 'healthy', x: 300, y: 110 },
				{ id: 'svc', label: 'Service EndpointSlice', role: 'Ready=True (Serving)', state: 'healthy', x: 560, y: 110 }
			],
			edges: [
				{ id: 'e2', source: 'pod', target: 'probe', label: 'Probes OK', state: 'healthy', animated: true },
				{ id: 'e3', source: 'probe', target: 'svc', label: 'Endpoint Ready', state: 'healthy', animated: true }
			],
			eventLog: ['[endpoints-controller] Added Pod IP to Service EndpointSlice (Ready=true)']
		});
	}

	return frames;
}

export function simulateScheduler(params: {
	cpuRequestMillicores: number;
	taintWorker1: boolean;
	toleratesTaint: boolean;
	topologySpread: boolean;
}): SimFrame[] {
	const w1Capacity = 2000;
	const w2Capacity = 1000;

	const w1CpuOk = params.cpuRequestMillicores <= w1Capacity;
	const w1TaintOk = !params.taintWorker1 || params.toleratesTaint;
	const w1Feasible = w1CpuOk && w1TaintOk;
	const w2Feasible = params.cpuRequestMillicores <= w2Capacity;

	const chosen = w1Feasible && (!params.topologySpread || !w2Feasible)
		? 'worker-1'
		: w2Feasible
			? 'worker-2'
			: w1Feasible
				? 'worker-1'
				: null;

	return [
		{
			id: 'sched-filter',
			title: '1. Filter Phase (Eliminate Infeasible Nodes)',
			summary: `Filtering for Pod cpuRequest=${params.cpuRequestMillicores}m (worker-1 cap=${w1Capacity}m, worker-2 cap=${w2Capacity}m).`,
			nodes: [
				{ id: 'pod', label: 'Pending Pod', role: `cpu=${params.cpuRequestMillicores}m`, state: 'active', x: 20, y: 110 },
				{
					id: 'w1',
					label: 'worker-1 (Zone A)',
					role: !w1CpuOk ? 'Filtered: Insufficient CPU' : !w1TaintOk ? 'Filtered: Untolerated Taint' : 'Feasible (2000m)',
					state: w1Feasible ? 'healthy' : 'error',
					x: 320,
					y: 35
				},
				{
					id: 'w2',
					label: 'worker-2 (Zone B)',
					role: w2Feasible ? 'Feasible (1000m)' : 'Filtered: Insufficient CPU',
					state: w2Feasible ? 'healthy' : 'error',
					x: 320,
					y: 190
				}
			],
			edges: [
				{ id: 'e1', source: 'pod', target: 'w1', label: w1Feasible ? 'Pass' : 'Reject', state: w1Feasible ? 'healthy' : 'error' },
				{ id: 'e2', source: 'pod', target: 'w2', label: w2Feasible ? 'Pass' : 'Reject', state: w2Feasible ? 'healthy' : 'error' }
			],
			eventLog: [
				`[scheduler:filter] worker-1=${w1Feasible ? 'FEASIBLE' : 'FILTERED'}, worker-2=${w2Feasible ? 'FEASIBLE' : 'FILTERED'}`
			]
		},
		{
			id: 'sched-bind',
			title: chosen ? `2. Score & Bind → ${chosen}` : '2. FailedScheduling (0 Feasible Nodes)',
			summary: chosen
				? `${chosen} wins scoring${params.topologySpread ? ' (Zone B favored by topologySpread)' : ''} and receives spec.nodeName.`
				: 'All nodes failed Filter predicates. Pod remains Pending with FailedScheduling event.',
			nodes: [
				{ id: 'pod', label: 'Pod', role: chosen ? `Bound to ${chosen}` : 'Pending (FailedScheduling)', state: chosen ? 'healthy' : 'error', x: 20, y: 110 },
				{ id: 'w1', label: 'worker-1 (Zone A)', role: chosen === 'worker-1' ? 'Selected Winner' : w1Feasible ? 'Runner-up' : 'Rejected', state: chosen === 'worker-1' ? 'healthy' : w1Feasible ? 'idle' : 'error', x: 320, y: 35 },
				{ id: 'w2', label: 'worker-2 (Zone B)', role: chosen === 'worker-2' ? 'Selected Winner' : w2Feasible ? 'Runner-up' : 'Rejected', state: chosen === 'worker-2' ? 'healthy' : w2Feasible ? 'idle' : 'error', x: 320, y: 190 }
			],
			edges: chosen
				? [{ id: 'e3', source: 'pod', target: chosen === 'worker-1' ? 'w1' : 'w2', label: 'Bind Node', state: 'healthy', animated: true }]
				: [],
			eventLog: [
				chosen
					? `[scheduler:bind] Bound Pod to ${chosen}`
					: `[scheduler:error] 0/2 nodes available: Insufficient cpu or untolerated taint`
			]
		}
	];
}

export function simulateNetworkingDns(params: {
	selectorMatches: boolean;
	defaultDenyEgress: boolean;
	allowDns53: boolean;
	ndots: number;
}): SimFrame[] {
	const dnsAllowed = !params.defaultDenyEgress || params.allowDns53;
	const searchHops = params.ndots >= 5 ? 4 : 1;

	const frames: SimFrame[] = [
		{
			id: 'net-dns',
			title: dnsAllowed
				? `1. CoreDNS Resolves Service (${searchHops} search attempt${searchHops > 1 ? 's' : ''})`
				: '1. DNS Blocked by Default-Deny Egress NetworkPolicy',
			summary: dnsAllowed
				? `Frontend queries CoreDNS (UDP/53) with ndots:${params.ndots} and receives ClusterIP 10.96.42.10.`
				: 'Default-deny Egress NetworkPolicy drops UDP/TCP 53 to kube-system CoreDNS. Connection hangs on DNS timeout.',
			nodes: [
				{ id: 'client', label: 'Frontend Pod', role: `ndots:${params.ndots}`, state: dnsAllowed ? 'active' : 'warning', x: 20, y: 110 },
				{ id: 'netpol', label: 'Egress NetPol', role: dnsAllowed ? 'UDP/53 Allowed' : 'Dropped UDP/53!', state: dnsAllowed ? 'healthy' : 'error', x: 280, y: 110 },
				{ id: 'dns', label: 'CoreDNS', role: dnsAllowed ? 'A -> 10.96.42.10' : 'Unreachable', state: dnsAllowed ? 'healthy' : 'error', x: 540, y: 110 }
			],
			edges: [
				{ id: 'e1', source: 'client', target: 'netpol', label: 'UDP :53', state: dnsAllowed ? 'healthy' : 'error', animated: true },
				...(dnsAllowed ? [{ id: 'e2', source: 'netpol', target: 'dns', label: 'Resolved', state: 'healthy' as const, animated: true }] : [])
			],
			eventLog: [
				dnsAllowed
					? `[coredns] Resolved api.default.svc.cluster.local -> 10.96.42.10 (ndots=${params.ndots})`
					: '[netpol] Egress packet to 10.96.0.10:53 dropped — add allow UDP/TCP 53 egress rule'
			]
		}
	];

	if (dnsAllowed) {
		frames.push({
			id: 'net-dnat',
			title: params.selectorMatches ? '2. kube-proxy / eBPF DNAT → Healthy Pod' : '2. Empty EndpointSlice (Connection Refused)',
			summary: params.selectorMatches
				? 'Datapath rewrites ClusterIP 10.96.42.10 to Ready backend Pod IP 10.244.2.19:8080.'
				: 'Service selector labels do not match any Ready Pod; EndpointSlice is empty and traffic drops/resets.',
			nodes: [
				{ id: 'client', label: 'Frontend Pod', role: 'Calls 10.96.42.10:80', state: 'healthy', x: 20, y: 110 },
				{ id: 'vip', label: 'EndpointSlice + DNAT', role: params.selectorMatches ? '1 Endpoint Ready' : '0 Endpoints!', state: params.selectorMatches ? 'healthy' : 'error', x: 280, y: 110 },
				{ id: 'api', label: 'API Pod', role: params.selectorMatches ? 'HTTP 200 OK' : 'Unmatched Labels', state: params.selectorMatches ? 'healthy' : 'warning', x: 540, y: 110 }
			],
			edges: [
				{ id: 'e3', source: 'client', target: 'vip', label: 'TCP :80', state: params.selectorMatches ? 'healthy' : 'error', animated: true },
				...(params.selectorMatches ? [{ id: 'e4', source: 'vip', target: 'api', label: 'DNAT :8080', state: 'healthy' as const, animated: true }] : [])
			],
			eventLog: [
				params.selectorMatches
					? '[kube-proxy] DNAT 10.96.42.10:80 -> 10.244.2.19:8080 succeeded'
					: '[endpoints] Service api has 0 ready addresses; verify spec.selector matches Pod labels'
			]
		});
	}

	return frames;
}

export function simulateCsiStorage(params: {
	volumeBindingMode: 'Immediate' | 'WaitForFirstConsumer';
	podZone: string;
	volumeZone: string;
	reclaimPolicy: 'Retain' | 'Delete';
}): SimFrame[] {
	const zoneMismatch = params.volumeBindingMode === 'Immediate' && params.podZone !== params.volumeZone;
	const effectiveZone = params.volumeBindingMode === 'WaitForFirstConsumer' ? params.podZone : params.volumeZone;

	return [
		{
			id: 'csi-1',
			title: params.volumeBindingMode === 'WaitForFirstConsumer' ? '1. WaitForFirstConsumer Defers Provisioning' : '1. Immediate Provisioning Picks Zone',
			summary:
				params.volumeBindingMode === 'WaitForFirstConsumer'
					? `PVC waits for Scheduler to place Pod in ${params.podZone}, then CSI creates disk in ${params.podZone}.`
					: `Immediate mode provisioned disk in ${params.volumeZone} before Pod was scheduled to ${params.podZone}.`,
			nodes: [
				{ id: 'pvc', label: 'PVC (10Gi RWO)', role: `Reclaim: ${params.reclaimPolicy}`, state: 'active', x: 20, y: 110 },
				{ id: 'csi', label: 'CSI Provisioner', role: `Disk Zone: ${effectiveZone}`, state: zoneMismatch ? 'warning' : 'healthy', x: 280, y: 110 },
				{ id: 'pod', label: `Pod (${params.podZone})`, role: zoneMismatch ? 'Volume Node Affinity Conflict!' : 'Bound & Mounted', state: zoneMismatch ? 'error' : 'healthy', x: 540, y: 110 }
			],
			edges: [
				{ id: 'e1', source: 'pvc', target: 'csi', label: params.volumeBindingMode, state: zoneMismatch ? 'warning' : 'healthy', animated: true },
				{ id: 'e2', source: 'csi', target: 'pod', label: zoneMismatch ? 'Zone Mismatch' : 'Mount RWO', state: zoneMismatch ? 'error' : 'healthy', animated: true }
			],
			eventLog: [
				zoneMismatch
					? `[scheduler] FailedScheduling: 1 node(s) had volume node affinity conflict (${params.volumeZone} != ${params.podZone})`
					: `[csi] Provisioned PV in ${effectiveZone} and mounted cleanly onto Pod`
			]
		}
	];
}

export function simulateRbacPss(params: {
	hasRoleBind: boolean;
	runAsNonRoot: boolean;
	allowPrivEsc: boolean;
	dropAllCaps: boolean;
}): SimFrame[] {
	const pssPass = params.runAsNonRoot && !params.allowPrivEsc && params.dropAllCaps;
	const allowed = params.hasRoleBind && pssPass;

	return [
		{
			id: 'sec-1',
			title: allowed ? 'API Request Admitted (RBAC + PSS Restricted Passed)' : 'API Request Denied at Security Gate',
			summary: !params.hasRoleBind
				? 'RBAC denied pods/create before admission.'
				: pssPass
					? 'ServiceAccount passed scoped RoleBinding and Pod satisfied Pod Security Standards (restricted).'
					: 'Pod Security Admission (restricted) rejected insecure container securityContext.',
			nodes: [
				{ id: 'sa', label: 'ServiceAccount', role: 'Scoped Identity', state: 'healthy', x: 20, y: 110 },
				{ id: 'rbac', label: 'RBAC Gate', role: params.hasRoleBind ? 'RoleBinding Allows' : '403 Forbidden', state: params.hasRoleBind ? 'healthy' : 'error', x: 280, y: 110 },
				{ id: 'pss', label: 'PSS Restricted Gate', role: pssPass ? 'Compliant' : 'Rejected Unsafe Spec', state: !params.hasRoleBind ? 'idle' : pssPass ? 'healthy' : 'error', x: 540, y: 110 }
			],
			edges: [
				{ id: 'e1', source: 'sa', target: 'rbac', label: 'AuthZ', state: params.hasRoleBind ? 'healthy' : 'error', animated: true },
				...(params.hasRoleBind ? [{ id: 'e2', source: 'rbac', target: 'pss', label: 'Admission', state: pssPass ? ('healthy' as const) : ('error' as const), animated: true }] : [])
			],
			eventLog: [
				allowed
					? '[admission] Allowed Pod creation under pod-security.kubernetes.io/enforce=restricted'
					: `[security-gate] Denied: rbac=${params.hasRoleBind}, runAsNonRoot=${params.runAsNonRoot}, allowPrivEsc=${params.allowPrivEsc}, dropALL=${params.dropAllCaps}`
			]
		}
	];
}

export function simulateHpaAutoscaling(params: {
	currentReplicas: number;
	cpuUtilizationPct: number;
	targetPct: number;
	hasCpuRequest: boolean;
	minReplicas: number;
	maxReplicas: number;
}): SimFrame[] {
	if (!params.hasCpuRequest) {
		return [
			{
				id: 'hpa-unknown',
				title: 'HPA Status: <unknown> / Scaling Disabled',
				summary: 'Pod template lacks resources.requests.cpu, so HPA cannot divide usage by requested CPU.',
				nodes: [
					{ id: 'metrics', label: 'Metrics Server', role: 'Raw millicores OK', state: 'healthy', x: 20, y: 110 },
					{ id: 'hpa', label: 'HPA Controller', role: '<unknown> / ' + params.targetPct + '%', state: 'error', x: 290, y: 110 },
					{ id: 'deploy', label: 'Deployment', role: `Stuck at ${params.currentReplicas} replicas`, state: 'warning', x: 560, y: 110 }
				],
				edges: [{ id: 'e1', source: 'metrics', target: 'hpa', label: 'Missing requests.cpu', state: 'error', animated: true }],
				eventLog: ['[hpa-controller] FailedGetResourceMetric: missing request for cpu on container']
			}
		];
	}

	const rawDesired = Math.ceil(params.currentReplicas * (params.cpuUtilizationPct / Math.max(1, params.targetPct)));
	const desired = Math.max(params.minReplicas, Math.min(params.maxReplicas, rawDesired));

	return [
		{
			id: 'hpa-scale',
			title: `HPA Scales ${params.currentReplicas} → ${desired} Replicas`,
			summary: `ceil(${params.currentReplicas} * (${params.cpuUtilizationPct}% / ${params.targetPct}%)) = ${rawDesired}, clamped to [${params.minReplicas}, ${params.maxReplicas}] = ${desired}.`,
			nodes: [
				{ id: 'metrics', label: 'Metrics Server', role: `Avg CPU: ${params.cpuUtilizationPct}%`, state: 'healthy', x: 20, y: 110 },
				{ id: 'hpa', label: 'HPA v2', role: `Target: ${params.targetPct}%`, state: 'active', x: 290, y: 110 },
				{ id: 'deploy', label: 'Deployment', role: `Replicas: ${params.currentReplicas} → ${desired}`, state: desired > params.currentReplicas ? 'warning' : 'healthy', x: 560, y: 110 }
			],
			edges: [
				{ id: 'e1', source: 'metrics', target: 'hpa', label: `${params.cpuUtilizationPct}%`, state: 'healthy', animated: true },
				{ id: 'e2', source: 'hpa', target: 'deploy', label: `Scale to ${desired}`, state: 'active', animated: true }
			],
			eventLog: [`[hpa-controller] Rescaled Deployment from ${params.currentReplicas} to ${desired} replicas`]
		}
	];
}

export function simulateRolloutRecovery(params: {
	replicas: number;
	maxSurge: number;
	maxUnavailable: number;
	v2Healthy: boolean;
	rollbackOnFail: boolean;
}): SimFrame[] {
	const minReady = Math.max(0, params.replicas - params.maxUnavailable);
	const surgeTotal = params.replicas + params.maxSurge;

	if (params.v2Healthy) {
		return [
			{
				id: 'roll-1',
				title: `1. Surge v2 Pods (Max Total ${surgeTotal})`,
				summary: `New ReplicaSet v2 creates ${params.maxSurge} surge Pod(s) while v1 maintains >= ${minReady} Ready Pods.`,
				nodes: [
					{ id: 'dep', label: 'Deployment', role: `Target ${params.replicas}`, state: 'active', x: 20, y: 110 },
					{ id: 'v1', label: 'ReplicaSet v1', role: `${minReady} Ready`, state: 'healthy', x: 290, y: 35 },
					{ id: 'v2', label: 'ReplicaSet v2', role: 'Passing readinessProbe', state: 'healthy', x: 290, y: 185 }
				],
				edges: [{ id: 'e1', source: 'dep', target: 'v2', label: 'Scale Up v2', state: 'healthy', animated: true }],
				eventLog: ['[deployment-controller] Scaled up ReplicaSet v2; v1 scaling down cleanly']
			},
			{
				id: 'roll-2',
				title: '2. Zero-Downtime Rollout Complete',
				summary: `All ${params.replicas} Pods run v2 and pass readinessProbe; v1 scaled to 0.`,
				nodes: [
					{ id: 'dep', label: 'Deployment', role: `${params.replicas}/${params.replicas} Available`, state: 'healthy', x: 20, y: 110 },
					{ id: 'v1', label: 'ReplicaSet v1', role: '0 Replicas (History)', state: 'idle', x: 290, y: 35 },
					{ id: 'v2', label: 'ReplicaSet v2', role: `${params.replicas} Ready`, state: 'healthy', x: 290, y: 185 }
				],
				edges: [{ id: 'e2', source: 'dep', target: 'v2', label: 'Active 100%', state: 'healthy', animated: true }],
				eventLog: ['[deployment-controller] Rollout successfully complete']
			}
		];
	}

	return [
		{
			id: 'roll-fail',
			title: '1. Rollout Halted: v2 Fails readinessProbe',
			summary: `v2 Pod fails readinessProbe; maxUnavailable=${params.maxUnavailable} preserves ${minReady} healthy v1 Pods so users stay online.`,
			nodes: [
				{ id: 'dep', label: 'Deployment', role: 'ProgressDeadline Warning', state: 'warning', x: 20, y: 110 },
				{ id: 'v1', label: 'ReplicaSet v1', role: `${minReady} Ready (Protected)`, state: 'healthy', x: 290, y: 35 },
				{ id: 'v2', label: 'ReplicaSet v2', role: 'NotReady (Failing Probe)', state: 'error', x: 290, y: 185 }
			],
			edges: [{ id: 'e1', source: 'dep', target: 'v2', label: 'Blocked', state: 'error', animated: true }],
			eventLog: ['[deployment-controller] Rollout paused: v2 failed readinessProbe while v1 capacity preserved']
		},
		{
			id: 'roll-recover',
			title: params.rollbackOnFail ? '2. Instant Rollback (kubectl rollout undo)' : '2. Degraded Wait Until Fix Applied',
			summary: params.rollbackOnFail
				? `Rollback restores ReplicaSet v1 back to ${params.replicas}/${params.replicas} Ready and terminates broken v2 Pods.`
				: 'Cluster keeps serving on protected v1 Pods until a patched v3 image is rolled out.',
			nodes: [
				{ id: 'dep', label: 'Deployment', role: params.rollbackOnFail ? 'Rolled Back to v1' : 'Waiting Patch', state: params.rollbackOnFail ? 'healthy' : 'warning', x: 20, y: 110 },
				{ id: 'v1', label: 'ReplicaSet v1', role: params.rollbackOnFail ? `${params.replicas} Ready` : `${minReady} Ready`, state: 'healthy', x: 290, y: 35 },
				{ id: 'v2', label: 'ReplicaSet v2', role: params.rollbackOnFail ? 'Scaled to 0' : 'Stuck NotReady', state: params.rollbackOnFail ? 'idle' : 'error', x: 290, y: 185 }
			],
			edges: [{ id: 'e2', source: 'dep', target: 'v1', label: params.rollbackOnFail ? 'Restored' : 'Holding', state: 'healthy', animated: true }],
			eventLog: [params.rollbackOnFail ? '[deployment-controller] Rolled back to revision 1 cleanly' : '[ops] Awaiting v3 fix']
		}
	];
}
