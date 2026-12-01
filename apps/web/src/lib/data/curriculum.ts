import type { LessonContent, Track } from '#lib/types/learning.ts';

export const TRACKS: Track[] = [
	{
		id: 't0-linux-networking',
		code: 'T0',
		title: 'Linux, OS & Networking Foundations',
		level: 'Beginner',
		summary: 'Processes, namespaces, cgroups v2, overlayfs, TCP/UDP, DNS, TLS, and diagnostic tooling.',
		certDomains: ['KCNA', 'CKS'],
		prerequisites: [],
		lessonIds: ['l0-linux-namespaces', 'l0-packet-dns-basics']
	},
	{
		id: 't1-containers-oci',
		code: 'T1',
		title: 'Containers & OCI Internals',
		level: 'Beginner',
		summary: 'OCI layers, multi-stage Containerfiles, containerd, CRI, rootless Podman, and memory limits.',
		certDomains: ['KCNA', 'CKAD', 'KCSA'],
		prerequisites: ['t0-linux-networking'],
		lessonIds: ['l1-oci-container-runtime']
	},
	{
		id: 't2-k8s-architecture',
		code: 'T2',
		title: 'Kubernetes Architecture & Control Plane',
		level: 'Beginner',
		summary: 'API Server, etcd Raft consensus, Scheduler, Controller Manager, Kubelet, and reconciliation loops.',
		certDomains: ['KCNA', 'CKA'],
		prerequisites: ['t1-containers-oci'],
		lessonIds: ['l2-control-plane-reconciliation']
	},
	{
		id: 't3-pods-workloads',
		code: 'T3',
		title: 'Pods & Workload Controllers',
		level: 'Beginner',
		summary: 'Pod lifecycle, startup/readiness/liveness probes, QoS, Deployments, StatefulSets, DaemonSets, Jobs.',
		certDomains: ['KCNA', 'CKAD', 'CKA'],
		prerequisites: ['t2-k8s-architecture'],
		lessonIds: ['l3-pod-lifecycle-probes', 'l3-deployment-rollouts']
	},
	{
		id: 't4-networking-dns',
		code: 'T4',
		title: 'Networking, Services & DNS',
		level: 'Intermediate',
		summary: 'CNI dataplane, ClusterIP/NodePort/LoadBalancer, EndpointSlice, CoreDNS ndots, Gateway API, NetworkPolicy.',
		certDomains: ['CKAD', 'CKA', 'CKS'],
		prerequisites: ['t3-pods-workloads'],
		lessonIds: ['l4-service-coredns-flow']
	},
	{
		id: 't5-storage-stateful',
		code: 'T5',
		title: 'Storage & Stateful Workloads',
		level: 'Intermediate',
		summary: 'PV/PVC binding, StorageClass dynamic CSI provisioning, StatefulSet volumeClaimTemplates, snapshots.',
		certDomains: ['CKAD', 'CKA'],
		prerequisites: ['t3-pods-workloads'],
		lessonIds: ['l5-csi-pvc-binding']
	},
	{
		id: 't6-cluster-admin',
		code: 'T6',
		title: 'Cluster Administration & GitOps',
		level: 'Intermediate',
		summary: 'kubeadm lifecycle, cordon/drain, etcd backup/restore, TLS CSRs, Helm v3, Kustomize, GitOps.',
		certDomains: ['CKA', 'KCNA'],
		prerequisites: ['t4-networking-dns', 't5-storage-stateful'],
		lessonIds: ['l6-etcd-drain-upgrades']
	},
	{
		id: 't7-security-hardening',
		code: 'T7',
		title: 'Security & Hardening',
		level: 'Advanced',
		summary: 'RBAC least privilege, Pod Security Standards (restricted), Secrets/KMS, supply chain & admission.',
		certDomains: ['KCSA', 'CKS', 'CKAD'],
		prerequisites: ['t4-networking-dns', 't6-cluster-admin'],
		lessonIds: ['l7-rbac-pss-restricted']
	},
	{
		id: 't8-observability-sre',
		code: 'T8',
		title: 'Observability & SRE',
		level: 'Advanced',
		summary: 'Prometheus, OpenTelemetry, SLIs/SLOs, HPA/VPA/KEDA, PDBs, topology spread, incident triage & DR.',
		certDomains: ['CKA', 'CKAD'],
		prerequisites: ['t3-pods-workloads', 't4-networking-dns'],
		lessonIds: ['l8-hpa-pdb-resilience']
	},
	{
		id: 't9-operators-platform',
		code: 'T9',
		title: 'Extensibility, Operators & Platform Eng',
		level: 'Expert',
		summary: 'CRDs, OpenAPI schema validation, controller-runtime workqueues, admission webhooks, IDPs.',
		certDomains: ['CKA'],
		prerequisites: ['t6-cluster-admin', 't7-security-hardening'],
		lessonIds: ['l9-crd-operator-loop']
	},
	{
		id: 't10-multicluster-internals',
		code: 'T10',
		title: 'Multi-Cluster, Hybrid, Edge & Internals',
		level: 'Expert',
		summary: 'Managed K8s, multi-cluster DR/DNS, edge k3s, API watch/informer caches, scheduler tuning.',
		certDomains: ['CKA', 'CKS'],
		prerequisites: ['t8-observability-sre', 't9-operators-platform'],
		lessonIds: ['l10-multicluster-informers']
	}
];

export const LESSONS: Record<string, LessonContent> = {
	'l0-linux-namespaces': {
		id: 'l0-linux-namespaces',
		trackId: 't0-linux-networking',
		title: 'Linux Namespaces & cgroups v2',
		subtitle: 'How the Linux kernel isolates visibility and caps CPU, memory, and PIDs for every container.',
		estimatedMinutes: 18,
		kubernetesVersion: 'v1.32',
		prerequisites: [],
		certDomains: ['KCNA', 'CKS'],
		commands: ['unshare --pid --fork --mount-proc ps aux', 'lsns', 'cat /sys/fs/cgroup/memory.max'],
		concepts: ['PID Namespace', 'NET Namespace', 'cgroups v2', 'overlayfs'],
		narrativeBlocks: [
			{
				heading: 'Containers Are Isolated Linux Processes',
				body: 'There is no "container object" inside the Linux kernel. Instead, a container is a regular process constrained by Namespaces (what it can see) and cgroups v2 (how much CPU, memory, and PIDs it can consume).'
			},
			{
				heading: 'Why Kubernetes Pods Share Certain Namespaces',
				body: 'Inside a Kubernetes Pod, containers share the Network (NET) and IPC namespaces via a pause container, allowing localhost communication while keeping separate Mount (MNT) and PID trees.'
			}
		],
		yamlSnippet: {
			filename: 'pod-resources-limits.yaml',
			code: `apiVersion: v1
kind: Pod
metadata:
  name: cgroup-demo
spec:
  containers:
    - name: app
      image: nginx:1.27-alpine
      resources:
        requests:
          cpu: "100m"
          memory: "64Mi"
        limits:
          cpu: "250m"
          memory: "128Mi"`
		},
		diagram: {
			title: 'Kernel Isolation Boundary (Pod Pause + Container)',
			description: 'Step through how kubelet and containerd assemble shared NET/IPC namespaces and per-container cgroup v2 limits.',
			nodes: [
				{ id: 'kernel', label: 'Linux Kernel', role: 'Namespaces + cgroups v2' },
				{ id: 'pause', label: 'Pod Sandbox (pause)', role: 'Owns shared NET/IPC NS' },
				{ id: 'app', label: 'App Container', role: 'Own MNT/PID NS + memory.max' }
			],
			steps: [
				{
					id: 'step-1',
					title: '1. Create Pod cgroup slice',
					caption: 'Kubelet creates kubepods.slice cgroup hierarchy enforcing aggregate Pod memory/CPU caps.',
					activeNodes: ['kernel'],
					yamlHighlight: 'resources.limits'
				},
				{
					id: 'step-2',
					title: '2. Start Pod Sandbox (NET NS)',
					caption: 'CRI spawns the pause container to hold the Pod IP eth0 interface and loopback.',
					activeNodes: ['kernel', 'pause']
				},
				{
					id: 'step-3',
					title: '3. Join App Container',
					caption: 'App container joins the Pod NET namespace while isolating its own rootfs via overlayfs.',
					activeNodes: ['pause', 'app'],
					yamlHighlight: 'image: nginx:1.27-alpine'
				}
			]
		},
		modes: {
			guided: {
				summary: 'Step-by-step walkthrough of how cgroup memory limits map to Pod specs.',
				steps: [
					'Inspect the kernel isolation steps in the diagram.',
					'Compare requests (scheduler guarantee) vs. limits (cgroup enforcement).',
					'Observe how memory limit breach triggers OOMKilled (exit code 137).'
				],
				hints: ['CPU limits throttle via CFS/bandwidth; memory limits trigger the kernel OOM killer.']
			},
			explore: {
				summary: 'Experiment freely with diagram transitions and cgroup resource fields.',
				steps: ['Toggle diagram steps in any order and inspect highlighted YAML fields.'],
				hints: ['Try changing QoS mental model: requests == limits produces Guaranteed QoS.']
			},
			challenge: {
				summary: 'Diagnose why a container exits with code 137 even when the node has free RAM.',
				steps: [
					'Identify which cgroup file enforces the Pod container limit.',
					'Verify the difference between node memory pressure and container memory.max.'
				],
				hints: ['Exit code 137 = 128 + 9 (SIGKILL from cgroup OOM killer).']
			}
		},
		hasRealLab: false,
		officialRefs: [
			{ label: 'Kubernetes Resource Management', url: 'https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/' }
		]
	},
	'l0-packet-dns-basics': {
		id: 'l0-packet-dns-basics',
		trackId: 't0-linux-networking',
		title: 'Linux Virtual Networking & DNS Resolution',
		subtitle: 'veth pairs, network bridges, routing tables, and DNS search domains.',
		estimatedMinutes: 20,
		kubernetesVersion: 'v1.32',
		prerequisites: ['l0-linux-namespaces'],
		certDomains: ['KCNA', 'CKA'],
		commands: ['ip addr show', 'ip route', 'ss -tulpn', 'dig +search my-svc'],
		concepts: ['veth pair', 'Linux bridge', 'resolv.conf', 'ndots'],
		narrativeBlocks: [
			{
				heading: 'Virtual Ethernet (veth) Pairs Connect Namespaces',
				body: 'A veth pair acts like a virtual patch cable with two interfaces: one end lives inside the Pod network namespace as eth0, and the other sits in the host root namespace attached to a CNI bridge or eBPF hook.'
			}
		],
		yamlSnippet: {
			filename: 'pod-dns-config.yaml',
			code: `apiVersion: v1
kind: Pod
metadata:
  name: dns-probe
spec:
  dnsPolicy: ClusterFirst
  containers:
    - name: netshoot
      image: busybox:1.37
      command: ["sleep", "3600"]`
		},
		diagram: {
			title: 'Pod eth0 to Host Bridge Packet Path',
			description: 'Trace an outbound packet from a Pod network namespace across its veth pair.',
			nodes: [
				{ id: 'pod-eth0', label: 'Pod eth0 (10.244.1.8)', role: 'Pod NET Namespace' },
				{ id: 'veth', label: 'Host vethX', role: 'Root NET Namespace' },
				{ id: 'cni', label: 'CNI Bridge / eBPF', role: 'L2/L3 Forwarding' }
			],
			steps: [
				{
					id: 's1',
					title: '1. Pod Default Route',
					caption: 'Packet leaves Pod eth0 toward default gateway inside Pod routing table.',
					activeNodes: ['pod-eth0']
				},
				{
					id: 's2',
					title: '2. Cross veth Boundary',
					caption: 'Kernel moves sk_buff across the veth peer into the host network namespace.',
					activeNodes: ['pod-eth0', 'veth']
				},
				{
					id: 's3',
					title: '3. CNI Datapath Routing',
					caption: 'Bridge or eBPF program routes packet locally or encapsulates for another node.',
					activeNodes: ['veth', 'cni']
				}
			]
		},
		modes: {
			guided: {
				summary: 'Follow a packet from Pod eth0 across the veth pair.',
				steps: ['Step through the 3 packet hops.', 'Inspect dnsPolicy: ClusterFirst behavior.'],
				hints: ['Default ndots:5 in Kubernetes causes short names to try cluster search suffixes first.']
			},
			explore: {
				summary: 'Inspect Pod-to-host interface bindings.',
				steps: ['Compare ClusterFirst vs Default dnsPolicy.'],
				hints: ['Trailing dots (example.com.) bypass search path expansion.']
			},
			challenge: {
				summary: 'Explain why external domain lookups generate 4+ NXDOMAIN queries before succeeding.',
				steps: ['Count dots in api.github.com vs ndots:5 threshold.'],
				hints: ['2 dots < 5 triggers search list appending svc.cluster.local first.']
			}
		},
		hasRealLab: false,
		officialRefs: [
			{ label: 'DNS for Services and Pods', url: 'https://kubernetes.io/docs/concepts/services-networking/dns-pod-service/' }
		]
	},
	'l1-oci-container-runtime': {
		id: 'l1-oci-container-runtime',
		trackId: 't1-containers-oci',
		title: 'OCI Images, CRI & Rootless Podman',
		subtitle: 'Multi-stage builds, immutable layers, containerd shims, and storage hygiene.',
		estimatedMinutes: 20,
		kubernetesVersion: 'v1.32',
		prerequisites: ['l0-linux-namespaces'],
		certDomains: ['KCNA', 'CKAD', 'KCSA'],
		commands: ['podman build -t kea-app:v1 .', 'podman images', 'podman system df'],
		concepts: ['OCI Image Manifest', 'CRI', 'containerd', 'Multi-stage build'],
		narrativeBlocks: [
			{
				heading: 'From Containerfile to Kubelet CRI',
				body: 'Kubelet never builds images or invokes a Docker CLI. It communicates over gRPC using the Container Runtime Interface (CRI) to containerd or CRI-O, which unpacks OCI image layers and spawns runc.'
			}
		],
		yamlSnippet: {
			filename: 'Containerfile',
			code: `FROM golang:1.24-alpine AS builder
WORKDIR /src
COPY . .
RUN CGO_ENABLED=0 go build -o /out/server ./cmd/server

FROM gcr.io/distroless/static-debian12:nonroot
COPY --from=builder /out/server /server
USER 65532:65532
ENTRYPOINT ["/server"]`
		},
		diagram: {
			title: 'Kubelet → CRI → containerd → runc Execution Stack',
			description: 'Visualize how Kubelet starts a Pod container without owning container internals.',
			nodes: [
				{ id: 'kubelet', label: 'Kubelet', role: 'Node Agent' },
				{ id: 'cri', label: 'containerd (CRI)', role: 'Image & Sandbox Manager' },
				{ id: 'runc', label: 'runc + shim', role: 'OCI Spawner' }
			],
			steps: [
				{ id: 's1', title: '1. RunPodSandbox', caption: 'Kubelet calls CRI RunPodSandbox.', activeNodes: ['kubelet', 'cri'] },
				{ id: 's2', title: '2. Pull & Unpack OCI Layers', caption: 'containerd verifies manifest digest and mounts overlayfs.', activeNodes: ['cri'] },
				{ id: 's3', title: '3. Spawn Container Process', caption: 'runc configures namespaces/cgroups and hands off to shim.', activeNodes: ['cri', 'runc'] }
			]
		},
		modes: {
			guided: {
				summary: 'Understand why multi-stage distroless images reduce both attack surface and Podman disk footprint.',
				steps: ['Review the 2-stage Containerfile.', 'Step through CRI sandbox creation.'],
				hints: ['Keeping lab images slim protects the 30 GB Windows 11 Podman budget.']
			},
			explore: {
				summary: 'Inspect OCI layer separation between build tools and runtime binaries.',
				steps: ['Compare alpine vs distroless nonroot runtime layers.'],
				hints: ['Distroless images omit shells and package managers.']
			},
			challenge: {
				summary: 'Reduce a 950 MB Go image down below 25 MB with non-root execution.',
				steps: ['Separate compiler stage from static runtime stage and set numeric UID.'],
				hints: ['Use numeric USER 65532:65532 so runAsNonRoot passes without /etc/passwd lookups.']
			}
		},
		hasRealLab: false,
		officialRefs: [
			{ label: 'Container Runtime Interface (CRI)', url: 'https://kubernetes.io/docs/concepts/architecture/cri/' }
		]
	},
	'l2-control-plane-reconciliation': {
		id: 'l2-control-plane-reconciliation',
		trackId: 't2-k8s-architecture',
		title: 'Control Plane & Declarative Reconciliation',
		subtitle: 'Follow a kubectl apply through API Server, etcd, Scheduler, Controller Manager, and Kubelet.',
		estimatedMinutes: 25,
		kubernetesVersion: 'v1.32',
		prerequisites: ['l1-oci-container-runtime'],
		certDomains: ['KCNA', 'CKA'],
		commands: ['kubectl apply -f deploy.yaml', 'kubectl get events --sort-by=.lastTimestamp'],
		concepts: ['API Server', 'etcd', 'Watch Stream', 'Reconciliation Loop'],
		narrativeBlocks: [
			{
				heading: 'Level-Triggered Reconciliation, Not Imperative Commands',
				body: 'Every Kubernetes controller continuously compares Desired State (stored in etcd via the API Server) against Observed State and takes corrective action until both converge.'
			}
		],
		yamlSnippet: {
			filename: 'reconcile-deploy.yaml',
			code: `apiVersion: apps/v1
kind: Deployment
metadata:
  name: web-api
spec:
  replicas: 3
  selector:
    matchLabels:
      app: web-api
  template:
    metadata:
      labels:
        app: web-api
    spec:
      containers:
        - name: api
          image: nginx:1.27-alpine`
		},
		diagram: {
			title: 'API Request & Control-Plane Watch Flow',
			description: 'Trace how only the API Server talks to etcd while controllers react over watch streams.',
			nodes: [
				{ id: 'apiserver', label: 'kube-apiserver', role: 'AuthN/AuthZ/Admission' },
				{ id: 'etcd', label: 'etcd', role: 'Raft State Store' },
				{ id: 'controller', label: 'Controller Manager', role: 'Creates ReplicaSet & Pods' },
				{ id: 'scheduler', label: 'kube-scheduler', role: 'Binds spec.nodeName' },
				{ id: 'kubelet', label: 'Kubelet', role: 'Starts Pod via CRI' }
			],
			steps: [
				{ id: 's1', title: '1. Persist Desired State', caption: 'API Server authenticates, admits, and writes Deployment to etcd.', activeNodes: ['apiserver', 'etcd'] },
				{ id: 's2', title: '2. Controller Creates Pods', caption: 'Deployment & ReplicaSet controllers observe change and create unscheduled Pods.', activeNodes: ['apiserver', 'controller'] },
				{ id: 's3', title: '3. Scheduler Binds Node', caption: 'Scheduler filters/scores nodes and writes spec.nodeName.', activeNodes: ['apiserver', 'scheduler'] },
				{ id: 's4', title: '4. Kubelet Converges', caption: 'Target Kubelet watches bound Pod and starts container via CRI.', activeNodes: ['apiserver', 'kubelet'] }
			]
		},
		modes: {
			guided: {
				summary: 'Walk through all 4 stages from kubectl apply to Running Pod.',
				steps: ['Observe why etcd is only accessed by kube-apiserver.', 'Follow watch notifications to controllers and kubelet.'],
				hints: ['No component pushes commands directly to Kubelet from Scheduler—everything flows via API Server state.']
			},
			explore: {
				summary: 'Inspect failure points if Scheduler or Controller Manager stops.',
				steps: ['Trace what stays Running vs what stalls in Pending.'],
				hints: ['Existing Pods keep running on nodes even if control plane temporarily restarts.']
			},
			challenge: {
				summary: 'A newly created Pod stays Pending with empty spec.nodeName and zero events. Identify the likely stalled component.',
				steps: ['Check control plane logs/pods for kube-scheduler health.'],
				hints: ['Pending without FailedScheduling events points to scheduler unavailability.']
			}
		},
		hasRealLab: true,
		officialRefs: [
			{ label: 'Kubernetes Cluster Architecture', url: 'https://kubernetes.io/docs/concepts/architecture/' }
		]
	},
	'l3-pod-lifecycle-probes': {
		id: 'l3-pod-lifecycle-probes',
		trackId: 't3-pods-workloads',
		title: 'Pod Lifecycle, Probes & Graceful Shutdown',
		subtitle: 'Pending, Running, CrashLoopBackOff, startup/readiness/liveness probes, and SIGTERM.',
		estimatedMinutes: 25,
		kubernetesVersion: 'v1.32',
		prerequisites: ['l2-control-plane-reconciliation'],
		certDomains: ['KCNA', 'CKAD', 'CKA'],
		commands: ['kubectl describe pod api-0', 'kubectl logs api-0 --previous'],
		concepts: ['readinessProbe', 'livenessProbe', 'startupProbe', 'SIGTERM'],
		narrativeBlocks: [
			{
				heading: 'Readiness Removes Traffic; Liveness Restarts Containers',
				body: 'Confusing readiness and liveness probes causes cascading outages: a failing readinessProbe cleanly removes the Pod IP from EndpointSlices, whereas a failing livenessProbe kills and restarts the container.'
			}
		],
		yamlSnippet: {
			filename: 'pod-probes.yaml',
			code: `apiVersion: v1
kind: Pod
metadata:
  name: resilient-api
spec:
  terminationGracePeriodSeconds: 30
  containers:
    - name: api
      image: nginx:1.27-alpine
      readinessProbe:
        httpGet: { path: /readyz, port: 8080 }
        periodSeconds: 5
      livenessProbe:
        httpGet: { path: /healthz, port: 8080 }
        initialDelaySeconds: 15`
		},
		diagram: {
			title: 'Pod Probe & Termination State Machine',
			description: 'Compare readiness gate removal versus liveness container restart.',
			nodes: [
				{ id: 'pending', label: 'Pending', role: 'Scheduling / Image Pull' },
				{ id: 'starting', label: 'Starting', role: 'startupProbe active' },
				{ id: 'ready', label: 'Running + Ready', role: 'In EndpointSlice' },
				{ id: 'unready', label: 'Running (NotReady)', role: 'Removed from Service' }
			],
			steps: [
				{ id: 's1', title: '1. Startup Gate', caption: 'startupProbe suppresses liveness/readiness until app initializes.', activeNodes: ['pending', 'starting'] },
				{ id: 's2', title: '2. Ready for Traffic', caption: 'readinessProbe succeeds; EndpointSlice marks Pod ready.', activeNodes: ['ready'] },
				{ id: 's3', title: '3. Readiness Failure', caption: 'Transient dependency loss removes Pod from Service without restarting it.', activeNodes: ['unready'], yamlHighlight: 'readinessProbe' }
			]
		},
		modes: {
			guided: {
				summary: 'Master when to use startup, readiness, and liveness probes safely.',
				steps: ['Step through startup → ready → unready transitions.', 'Inspect terminationGracePeriodSeconds.'],
				hints: ['Never point livenessProbe at an external database dependency!']
			},
			explore: {
				summary: 'Inspect CrashLoopBackOff backoff progression.',
				steps: ['Review previous container logs via --previous flagMental model.'],
				hints: ['Backoff doubles: 10s, 20s, 40s, up to 5 minutes.']
			},
			challenge: {
				summary: 'Stop cascading restarts when PostgreSQL blips for 20 seconds.',
				steps: ['Separate /readyz (checks DB) from /healthz (checks process loop only).'],
				hints: ['Keep liveness strictly local to the container process.']
			}
		},
		hasRealLab: true,
		officialRefs: [
			{ label: 'Pod Lifecycle & Probes', url: 'https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/' }
		]
	},
	'l3-deployment-rollouts': {
		id: 'l3-deployment-rollouts',
		trackId: 't3-pods-workloads',
		title: 'Deployments, Rolling Updates & Instant Rollbacks',
		subtitle: 'Zero-downtime maxSurge / maxUnavailable mechanics across ReplicaSets.',
		estimatedMinutes: 22,
		kubernetesVersion: 'v1.32',
		prerequisites: ['l3-pod-lifecycle-probes'],
		certDomains: ['KCNA', 'CKAD', 'CKA'],
		commands: ['kubectl rollout status deploy/web', 'kubectl rollout undo deploy/web'],
		concepts: ['ReplicaSet', 'maxSurge', 'maxUnavailable', 'Rollout'],
		narrativeBlocks: [
			{
				heading: 'Two ReplicaSets Coordinate Every Deployment Update',
				body: 'Updating a Deployment Pod template creates a new ReplicaSet and scales it up according to maxSurge while scaling down the old ReplicaSet within maxUnavailable bounds.'
			}
		],
		yamlSnippet: {
			filename: 'deployment-strategy.yaml',
			code: `apiVersion: apps/v1
kind: Deployment
metadata:
  name: web
spec:
  replicas: 4
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxSurge: 1
      maxUnavailable: 0`
		},
		diagram: {
			title: 'Zero-Downtime RollingUpdate (maxSurge: 1, maxUnavailable: 0)',
			description: 'Watch new ReplicaSet pods pass readiness before old pods terminate.',
			nodes: [
				{ id: 'deploy', label: 'Deployment (web)', role: 'Owns ReplicaSets' },
				{ id: 'rs-v1', label: 'ReplicaSet v1', role: 'Scaling 4 → 0' },
				{ id: 'rs-v2', label: 'ReplicaSet v2', role: 'Scaling 0 → 4' }
			],
			steps: [
				{ id: 's1', title: '1. Surge New Pod', caption: 'v2 scales to 1 while all 4 v1 pods remain Ready.', activeNodes: ['deploy', 'rs-v2'] },
				{ id: 's2', title: '2. Readiness Confirmed', caption: 'Once v2 pod passes readinessProbe, one v1 pod begins graceful termination.', activeNodes: ['rs-v1', 'rs-v2'] }
			]
		},
		modes: {
			guided: { summary: 'Trace zero-downtime rollout constraints.', steps: ['Check maxUnavailable: 0 guarantees full capacity.'], hints: ['Set readinessProbe before relying on RollingUpdate!'] },
			explore: { summary: 'Compare RollingUpdate vs Recreate strategies.', steps: ['Review when Stateful/RWO workloads require Recreate.'], hints: ['Recreate terminates all old pods before starting new ones.'] },
			challenge: { summary: 'A rollout froze at 1 Ready new pod and 3 old pods.', steps: ['Inspect new ReplicaSet Pod events and readiness status.'], hints: ['maxUnavailable: 0 prevents terminating old pods if new pod never turns Ready.'] }
		},
		hasRealLab: true,
		officialRefs: [
			{ label: 'Deployments', url: 'https://kubernetes.io/docs/concepts/workloads/controllers/deployment/' }
		]
	},
	'l4-service-coredns-flow': {
		id: 'l4-service-coredns-flow',
		trackId: 't4-networking-dns',
		title: 'Services, EndpointSlices, CoreDNS & NetworkPolicies',
		subtitle: 'How ClusterIP virtual IPs load-balance across healthy Pod endpoints.',
		estimatedMinutes: 25,
		kubernetesVersion: 'v1.32',
		prerequisites: ['l3-deployment-rollouts', 'l0-packet-dns-basics'],
		certDomains: ['CKAD', 'CKA', 'CKS'],
		commands: ['kubectl get endpointslices -l kubernetes.io/service-name=api', 'kubectl describe netpol'],
		concepts: ['ClusterIP', 'EndpointSlice', 'CoreDNS', 'NetworkPolicy'],
		narrativeBlocks: [
			{
				heading: 'Services Are Virtual Control-Plane Routing Rules',
				body: 'A ClusterIP is never bound to a physical NIC. kube-proxy (iptables/IPVS) or eBPF CNI translates the Service VIP directly to a Ready Pod IP listed in EndpointSlice.'
			}
		],
		yamlSnippet: {
			filename: 'service-netpol.yaml',
			code: `apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: allow-frontend-to-api
spec:
  podSelector:
    matchLabels:
      app: api
  policyTypes: ["Ingress"]
  ingress:
    - from:
        - podSelector:
            matchLabels:
              app: frontend
      ports:
        - protocol: TCP
          port: 8080`
		},
		diagram: {
			title: 'DNS Lookup → Service VIP → Ready Pod IP',
			description: 'Trace client DNS resolution and virtual IP translation.',
			nodes: [
				{ id: 'client', label: 'Frontend Pod', role: 'Calls api.default.svc' },
				{ id: 'dns', label: 'CoreDNS', role: 'Returns 10.96.42.10' },
				{ id: 'vip', label: 'kube-proxy / eBPF', role: 'DNAT to Ready Endpoint' },
				{ id: 'backend', label: 'API Pod', role: 'Receives packet on :8080' }
			],
			steps: [
				{ id: 's1', title: '1. CoreDNS Query', caption: 'Frontend resolves api -> 10.96.42.10 via UDP/53.', activeNodes: ['client', 'dns'] },
				{ id: 's2', title: '2. DNAT via EndpointSlice', caption: 'Node datapath rewrites destination VIP to healthy Pod IP.', activeNodes: ['client', 'vip', 'backend'] }
			]
		},
		modes: {
			guided: { summary: 'Connect DNS, EndpointSlices, and NetworkPolicy.', steps: ['Verify selector matches Pod labels.', 'Check UDP/TCP 53 egress when applying default-deny NetworkPolicy.'], hints: ['Default-deny egress breaks DNS unless port 53 to kube-system is explicitly allowed!'] },
			explore: { summary: 'Inspect ClusterIP vs Headless (clusterIP: None) DNS records.', steps: ['Compare single VIP A-record vs multi-A Pod IP records.'], hints: ['StatefulSets rely on Headless Services for stable pod-0 DNS names.'] },
			challenge: { summary: 'Fix an empty EndpointSlice returning Connection Refused.', steps: ['Compare Service spec.selector labels against Pod metadata.labels.'], hints: ['EndpointSlice stays empty if labels mismatch or Pods are NotReady.'] }
		},
		hasRealLab: true,
		officialRefs: [
			{ label: 'Service Networking', url: 'https://kubernetes.io/docs/concepts/services-networking/service/' }
		]
	},
	'l5-csi-pvc-binding': {
		id: 'l5-csi-pvc-binding',
		trackId: 't5-storage-stateful',
		title: 'PV/PVC Lifecycle & Dynamic CSI Provisioning',
		subtitle: 'StorageClass, accessModes, WaitForFirstConsumer, and StatefulSet persistence.',
		estimatedMinutes: 22,
		kubernetesVersion: 'v1.32',
		prerequisites: ['l3-deployment-rollouts'],
		certDomains: ['CKAD', 'CKA'],
		commands: ['kubectl get sc,pv,pvc', 'kubectl describe pvc db-data-0'],
		concepts: ['PersistentVolumeClaim', 'StorageClass', 'CSI', 'WaitForFirstConsumer'],
		narrativeBlocks: [
			{
				heading: 'Topology-Aware Dynamic Provisioning',
				body: 'Using volumeBindingMode: WaitForFirstConsumer delays volume creation until the Scheduler picks a node for the consuming Pod, avoiding zone-mismatch deadlocks.'
			}
		],
		yamlSnippet: {
			filename: 'pvc-storageclass.yaml',
			code: `apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: postgres-data
spec:
  accessModes: ["ReadWriteOnce"]
  storageClassName: standard
  resources:
    requests:
      storage: 10Gi`
		},
		diagram: {
			title: 'WaitForFirstConsumer CSI Bind Sequence',
			description: 'Prevent zonal volume attachment deadlocks during scheduling.',
			nodes: [
				{ id: 'pvc', label: 'PVC (Pending)', role: 'Requests 10Gi' },
				{ id: 'sched', label: 'Scheduler', role: 'Selects Node in Zone A' },
				{ id: 'csi', label: 'CSI Provisioner', role: 'Creates Disk in Zone A & Binds PV' }
			],
			steps: [
				{ id: 's1', title: '1. PVC Waits', caption: 'PVC stays Pending until a Pod references it.', activeNodes: ['pvc'] },
				{ id: 's2', title: '2. Scheduler Chooses Zone', caption: 'Scheduler binds Pod to node in Zone A.', activeNodes: ['pvc', 'sched'] },
				{ id: 's3', title: '3. CSI Provisions & Binds', caption: 'CSI creates volume in matching zone and binds PV to PVC.', activeNodes: ['sched', 'csi'] }
			]
		},
		modes: {
			guided: { summary: 'Follow WaitForFirstConsumer binding.', steps: ['Compare Immediate vs WaitForFirstConsumer.'], hints: ['RWO volumes can only attach to one node at a time.'] },
			explore: { summary: 'Inspect Retain vs Delete reclaimPolicy.', steps: ['Verify data safety implications of reclaimPolicy.'], hints: ['Production databases should use Retain or automated snapshots.'] },
			challenge: { summary: 'Resolve a Pod stuck in Multi-Attach error during rolling update.', steps: ['Check Deployment strategy on RWO PVC workloads.'], hints: ['Use Recreate or StatefulSet rather than RollingUpdate maxSurge with RWO PVCs.'] }
		},
		hasRealLab: true,
		officialRefs: [
			{ label: 'Persistent Volumes', url: 'https://kubernetes.io/docs/concepts/storage/persistent-volumes/' }
		]
	},
	'l6-etcd-drain-upgrades': {
		id: 'l6-etcd-drain-upgrades',
		trackId: 't6-cluster-admin',
		title: 'Node Maintenance, etcd Backup & Cluster Upgrades',
		subtitle: 'Safe cordon/drain, etcdctl snapshots, version skew, Helm & Kustomize.',
		estimatedMinutes: 30,
		kubernetesVersion: 'v1.32',
		prerequisites: ['l4-service-coredns-flow', 'l5-csi-pvc-binding'],
		certDomains: ['CKA', 'KCNA'],
		commands: ['kubectl drain node-2 --ignore-daemonsets --delete-emptydir-data', 'etcdctl snapshot save /tmp/etcd.db'],
		concepts: ['cordon/drain', 'etcd snapshot', 'Version Skew', 'Helm & Kustomize'],
		narrativeBlocks: [
			{
				heading: 'Zero-Surprise Node Drains & Control-Plane Order',
				body: 'Always upgrade kube-apiserver first, keep kubelet within supported minor version skew, and snapshot etcd before every control-plane upgrade.'
			}
		],
		yamlSnippet: {
			filename: 'kustomization.yaml',
			code: `apiVersion: kustomize.config.k8s.io/v1beta1
kind: Kustomization
resources:
  - ../../base
patches:
  - patch: |-
      - op: replace
        path: /spec/replicas
        value: 3
    target:
      kind: Deployment
      name: web`
		},
		diagram: {
			title: 'Ordered Cluster Upgrade Sequence',
			description: 'Respect Kubernetes version skew policy across control plane and worker nodes.',
			nodes: [
				{ id: 'backup', label: '1. etcd Snapshot', role: 'Verified backup' },
				{ id: 'cp', label: '2. Control Plane', role: 'API Server → Controller → Scheduler' },
				{ id: 'worker', label: '3. Drain & Upgrade Nodes', role: 'Cordon → Evict → Upgrade Kubelet' }
			],
			steps: [
				{ id: 's1', title: '1. Snapshot etcd', caption: 'Verify snapshot status before mutating control plane.', activeNodes: ['backup'] },
				{ id: 's2', title: '2. Upgrade Control Plane', caption: 'Upgrade primary then secondary control plane nodes.', activeNodes: ['backup', 'cp'] },
				{ id: 's3', title: '3. Rolling Node Drain', caption: 'Drain one worker at a time respecting PodDisruptionBudgets.', activeNodes: ['cp', 'worker'] }
			]
		},
		modes: {
			guided: { summary: 'Step through safe etcd snapshot and node drain.', steps: ['Follow backup -> control plane -> worker sequence.'], hints: ['PodDisruptionBudget can block drain if minAvailable cannot be satisfied.'] },
			explore: { summary: 'Inspect Kustomize vs Helm packaging tradeoffs.', steps: ['Compare overlay patching vs templated Helm charts.'], hints: ['Both integrate cleanly into GitOps controllers like Argo CD and Flux.'] },
			challenge: { summary: 'Recover a cluster where kubectl drain hangs indefinitely.', steps: ['Inspect PDBs and remaining pods on the cordoned node.'], hints: ['Check kubectl get pdb -A for minAvailable == current replicas.'] }
		},
		hasRealLab: true,
		officialRefs: [
			{ label: 'Upgrading kubeadm clusters', url: 'https://kubernetes.io/docs/tasks/administer-cluster/kubeadm/kubeadm-upgrade/' }
		]
	},
	'l7-rbac-pss-restricted': {
		id: 'l7-rbac-pss-restricted',
		trackId: 't7-security-hardening',
		title: 'RBAC Least Privilege & Pod Security Standards',
		subtitle: 'Scoped Roles, ServiceAccount token hygiene, and PSS restricted enforcement.',
		estimatedMinutes: 25,
		kubernetesVersion: 'v1.32',
		prerequisites: ['l6-etcd-drain-upgrades'],
		certDomains: ['KCSA', 'CKS', 'CKAD'],
		commands: ['kubectl auth can-i list pods --as=system:serviceaccount:app:reader -n app'],
		concepts: ['RBAC', 'Pod Security Standards', 'seccompProfile', 'Least Privilege'],
		narrativeBlocks: [
			{
				heading: 'Defense in Depth Beyond Namespaces',
				body: 'Namespace boundaries organize resources; they do not harden host kernels. Enforce Pod Security Standards (restricted), drop ALL Linux capabilities, and bind minimal namespace-scoped Roles.'
			}
		],
		yamlSnippet: {
			filename: 'restricted-pod-security.yaml',
			code: `apiVersion: v1
kind: Pod
metadata:
  name: hardened-worker
spec:
  automountServiceAccountToken: false
  securityContext:
    runAsNonRoot: true
    seccompProfile:
      type: RuntimeDefault
  containers:
    - name: worker
      image: gcr.io/distroless/static-debian12:nonroot
      securityContext:
        allowPrivilegeEscalation: false
        readOnlyRootFilesystem: true
        capabilities:
          drop: ["ALL"]`
		},
		diagram: {
			title: 'API AuthN → RBAC AuthZ → Pod Security Admission',
			description: 'Evaluate how every Pod creation passes identity, RBAC, and PSS restricted gates.',
			nodes: [
				{ id: 'authn', label: 'AuthN', role: 'OIDC / SA Token' },
				{ id: 'rbac', label: 'RBAC AuthZ', role: 'Role + RoleBinding' },
				{ id: 'psa', label: 'Pod Security Admission', role: 'Enforces restricted profile' }
			],
			steps: [
				{ id: 's1', title: '1. Authenticate Caller', caption: 'API Server verifies client cert or bound ServiceAccount JWT.', activeNodes: ['authn'] },
				{ id: 's2', title: '2. Check RBAC Verbs', caption: 'Verify Role grants create pods in target namespace.', activeNodes: ['authn', 'rbac'] },
				{ id: 's3', title: '3. Enforce PSS Restricted', caption: 'Admission rejects privileged, root, or missing drop ALL.', activeNodes: ['rbac', 'psa'], yamlHighlight: 'capabilities.drop' }
			]
		},
		modes: {
			guided: { summary: 'Audit a Pod manifest against PSS restricted.', steps: ['Check runAsNonRoot, allowPrivilegeEscalation: false, drop: ["ALL"], RuntimeDefault seccomp.'], hints: ['Set automountServiceAccountToken: false when the Pod does not call the Kubernetes API.'] },
			explore: { summary: 'Test Role vs ClusterRole scoping mentally.', steps: ['Verify why RoleBinding + ClusterRole scopes permissions to one namespace.'], hints: ['Avoid ClusterRoleBindings for app workloads.'] },
			challenge: { summary: 'Fix a Pod rejected by pod-security.kubernetes.io/enforce=restricted.', steps: ['Add missing securityContext fields without granting extra privileges.'], hints: ['Check both pod-level and container-level securityContext requirements.'] }
		},
		hasRealLab: true,
		officialRefs: [
			{ label: 'Pod Security Standards', url: 'https://kubernetes.io/docs/concepts/security/pod-security-standards/' }
		]
	},
	'l8-hpa-pdb-resilience': {
		id: 'l8-hpa-pdb-resilience',
		trackId: 't8-observability-sre',
		title: 'Autoscaling (HPA), PDBs & SRE Incident Triage',
		subtitle: 'SLI-driven autoscaling, stabilization windows, and disruption budgets.',
		estimatedMinutes: 25,
		kubernetesVersion: 'v1.32',
		prerequisites: ['l4-service-coredns-flow'],
		certDomains: ['CKA', 'CKAD'],
		commands: ['kubectl get hpa,pdb', 'kubectl top pods -A'],
		concepts: ['autoscaling/v2', 'PodDisruptionBudget', 'TopologySpreadConstraints', 'SLI/SLO'],
		narrativeBlocks: [
			{
				heading: 'Scale Smoothly Without Thrashing',
				body: 'HorizontalPodAutoscaler v2 calculates desiredReplicas = ceil(currentReplicas * (currentMetric / desiredMetric)) and uses scaleDown stabilization windows to prevent oscillation.'
			}
		],
		yamlSnippet: {
			filename: 'hpa-pdb.yaml',
			code: `apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: web-hpa
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: web
  minReplicas: 2
  maxReplicas: 10
  metrics:
    - type: Resource
      resource:
        name: cpu
        target:
          type: Utilization
          averageUtilization: 70`
		},
		diagram: {
			title: 'Metrics Pipeline → HPA Controller → Deployment Scale',
			description: 'Trace metric sampling through HPA stabilization and PDB protection.',
			nodes: [
				{ id: 'metrics', label: 'Metrics Server / Prometheus', role: 'CPU/Custom Metrics' },
				{ id: 'hpa', label: 'HPA Controller', role: '15s Sync Loop' },
				{ id: 'pdb', label: 'PDB Guard', role: 'Protects minAvailable' }
			],
			steps: [
				{ id: 's1', title: '1. Scrape Utilization', caption: 'HPA fetches pod CPU utilization against spec.requests.', activeNodes: ['metrics', 'hpa'] },
				{ id: 's2', title: '2. Scale & Protect Availability', caption: 'Deployment scales within min/max while PDB guards voluntary evictions.', activeNodes: ['hpa', 'pdb'] }
			]
		},
		modes: {
			guided: { summary: 'Understand why HPA Utilization requires CPU requests.', steps: ['Inspect HPA formula and stabilizationWindowSeconds.'], hints: ['Missing resources.requests.cpu causes HPA status Unknown!'] },
			explore: { summary: 'Pair HPA with topologySpreadConstraints across zones.', steps: ['Verify AZ resilience during node failures.'], hints: ['Combine maxSkew: 1 with ScheduleAnyway or DoNotSchedule deliberately.'] },
			challenge: { summary: 'HPA reports <unknown>/70% and refuses to scale.', steps: ['Identify missing prerequisite on Pod template or metrics-server.'], hints: ['Check container resources.requests.cpu first.'] }
		},
		hasRealLab: true,
		officialRefs: [
			{ label: 'Horizontal Pod Autoscaling', url: 'https://kubernetes.io/docs/tasks/run-application/horizontal-pod-autoscale/' }
		]
	},
	'l9-crd-operator-loop': {
		id: 'l9-crd-operator-loop',
		trackId: 't9-operators-platform',
		title: 'CRDs, Reconciliation Queues & Platform APIs',
		subtitle: 'Extending Kubernetes declaratively with OpenAPI schemas and operators.',
		estimatedMinutes: 28,
		kubernetesVersion: 'v1.32',
		prerequisites: ['l7-rbac-pss-restricted'],
		certDomains: ['CKA'],
		commands: ['kubectl get crds', 'kubectl explain postgrescluster.spec'],
		concepts: ['CustomResourceDefinition', 'Operator Pattern', 'Workqueue', 'Finalizer'],
		narrativeBlocks: [
			{
				heading: 'Operators Encode Operational Runbooks in Code',
				body: 'A CustomResourceDefinition extends the Kubernetes API server with typed OpenAPI validation, while a controller watches custom resources, uses finalizers for safe cleanup, and updates status subresources.'
			}
		],
		yamlSnippet: {
			filename: 'crd-snippet.yaml',
			code: `apiVersion: apiextensions.k8s.io/v1
kind: CustomResourceDefinition
metadata:
  name: databases.platform.kea.dev
spec:
  group: platform.kea.dev
  names:
    kind: Database
    plural: databases
  scope: Namespaced
  versions:
    - name: v1alpha1
      served: true
      storage: true
      subresources:
        status: {}`
		},
		diagram: {
			title: 'Informer Cache → Workqueue → Reconcile(ctx, req)',
			description: 'Inspect how controller-runtime deduplicates events and updates status.',
			nodes: [
				{ id: 'informer', label: 'SharedInformer', role: 'Watch + Local Cache' },
				{ id: 'queue', label: 'RateLimitingQueue', role: 'Deduplicates Namespace/Name' },
				{ id: 'reconcile', label: 'Reconciler', role: 'Idempotent Convergence' }
			],
			steps: [
				{ id: 's1', title: '1. Watch Event Enqueues Key', caption: 'Informer receives Add/Update and enqueues NamespacedName only.', activeNodes: ['informer', 'queue'] },
				{ id: 's2', title: '2. Idempotent Reconcile', caption: 'Reconciler reads latest state from cache and converges child resources.', activeNodes: ['queue', 'reconcile'] }
			]
		},
		modes: {
			guided: { summary: 'Learn why workqueues pass keys rather than full objects.', steps: ['Inspect Informer cache + status subresource split.'], hints: ['Separating spec and status prevents infinite reconcile loops.'] },
			explore: { summary: 'Explore finalizer deletion lifecycle.', steps: ['Trace deletionTimestamp before finalizer removal.'], hints: ['Never remove a finalizer until external cleanup succeeds.'] },
			challenge: { summary: 'A Custom Resource stays stuck in Terminating forever.', steps: ['Identify orphaned finalizer with dead controller.'], hints: ['Inspect metadata.finalizers on the stuck resource.'] }
		},
		hasRealLab: false,
		officialRefs: [
			{ label: 'Custom Resources', url: 'https://kubernetes.io/docs/concepts/extend-kubernetes/api-extension/custom-resources/' }
		]
	},
	'l10-multicluster-informers': {
		id: 'l10-multicluster-informers',
		trackId: 't10-multicluster-internals',
		title: 'Multi-Cluster DR, Edge & API Server Internals',
		subtitle: 'Active-active vs active-passive DR, k3s edge topologies, and API watch caches.',
		estimatedMinutes: 30,
		kubernetesVersion: 'v1.32',
		prerequisites: ['l8-hpa-pdb-resilience', 'l9-crd-operator-loop'],
		certDomains: ['CKA', 'CKS'],
		commands: ['kubectl get --raw /metrics | head', 'kubectl config get-contexts'],
		concepts: ['Multi-Cluster DR', 'API Priority & Fairness', 'Watch Cache', 'Edge k3s'],
		narrativeBlocks: [
			{
				heading: 'Never Stretch One Control Plane Across High-Latency WANs',
				body: 'Keep each etcd cluster within low-latency regional AZs. Achieve multi-region resilience via independent clusters, GitOps state sync, global DNS/Anycast routing, and replicated data planes.'
			}
		],
		yamlSnippet: {
			filename: 'apf-flowschema.yaml',
			code: `apiVersion: flowcontrol.apiserver.k8s.io/v1
kind: FlowSchema
metadata:
  name: critical-health-checks
spec:
  matchingPrecedence: 100
  priorityLevelConfiguration:
    name: workload-high`
		},
		diagram: {
			title: 'Multi-Region Active-Active GitOps Topology',
			description: 'Independent regional control planes fed from declarative GitOps.',
			nodes: [
				{ id: 'glb', label: 'Global DNS / GSLB', role: 'Health-checked routing' },
				{ id: 'region-a', label: 'Cluster Region A', role: 'Independent etcd + workers' },
				{ id: 'region-b', label: 'Cluster Region B', role: 'Independent etcd + workers' }
			],
			steps: [
				{ id: 's1', title: '1. Healthy Dual-Region Serve', caption: 'Traffic routes to nearest healthy regional ingress.', activeNodes: ['glb', 'region-a', 'region-b'] },
				{ id: 's2', title: '2. Region A Drain / Failover', caption: 'GSLB shifts 100% traffic to Region B without cross-WAN etcd split-brain.', activeNodes: ['glb', 'region-b'] }
			]
		},
		modes: {
			guided: { summary: 'Design blast-radius-isolated multi-cluster DR.', steps: ['Inspect independent control planes vs stretched etcd risks.'], hints: ['GitOps keeps cluster manifests convergent without sharing an API server.'] },
			explore: { summary: 'Inspect API Priority & Fairness (APF) queuing.', steps: ['Prevent noisy list-watch clients from starving kubelet heartbeats.'], hints: ['Use resourceVersion="0" or watch pagination for large clusters.'] },
			challenge: { summary: 'Design a 2-region failover architecture for RPO < 1m, RTO < 2m.', steps: ['Eliminate single-region control-plane SPOFs in Architecture Studio.'], hints: ['Pair active-active stateless clusters with async/multi-region database replication.'] }
		},
		hasRealLab: false,
		officialRefs: [
			{ label: 'API Priority and Fairness', url: 'https://kubernetes.io/docs/concepts/cluster-administration/flow-control/' }
		]
	}
};

export const TRACK_MAP = new Map<string, Track>(TRACKS.map((t) => [t.id, t]));

export function getLessonsForTrack(trackId: string): LessonContent[] {
	const track = TRACK_MAP.get(trackId);
	if (!track) return [];
	return track.lessonIds.map((id) => LESSONS[id]).filter((l): l is LessonContent => Boolean(l));
}

export function getAllLessons(): LessonContent[] {
	return TRACKS.flatMap((t) => getLessonsForTrack(t.id));
}
