import type {
	ArchNode,
	ArchValidationFinding,
	ArchValidationReport,
	ArchitectureDesign,
	GuidedArchitectureProject,
	ReferenceBlueprint
} from '@kea/contracts';

export function validateArchitectureDesign(design: ArchitectureDesign): ArchValidationReport {
	const findings: ArchValidationFinding[] = [];
	const isProd = design.profile === 'ha_production' || design.profile === 'regulated_pci';

	const cpNodes: ArchNode[] = [];
	const workerNodes: ArchNode[] = [];
	const ingressNodes: ArchNode[] = [];
	const workloadNodes: ArchNode[] = [];
	const netPolNodes: ArchNode[] = [];
	const obsNodes: ArchNode[] = [];
	const kmsNodes: ArchNode[] = [];
	const storageNodes: ArchNode[] = [];

	let totalCpuCores = 0;
	let totalMemoryGi = 0;
	const nodeIds = new Set<string>();

	for (const n of design.nodes) {
		nodeIds.add(n.id);
		const mult = Math.max(1, n.replicas);
		totalCpuCores += n.cpuCores * mult;
		totalMemoryGi += n.memoryGi * mult;

		switch (n.kind) {
			case 'control_plane':
				cpNodes.push(n);
				break;
			case 'worker_pool':
				workerNodes.push(n);
				break;
			case 'ingress':
				ingressNodes.push(n);
				break;
			case 'workload':
				workloadNodes.push(n);
				break;
			case 'network_policy':
				netPolNodes.push(n);
				break;
			case 'observability':
				obsNodes.push(n);
				break;
			case 'kms_secrets':
				kmsNodes.push(n);
				break;
			case 'storage':
				storageNodes.push(n);
				break;
		}
	}

	if (cpNodes.length === 0) {
		findings.push({
			ruleId: 'ARCH-CP-MISSING',
			severity: 'critical',
			category: 'availability',
			title: 'Missing Control Plane',
			detail: 'Architecture has no control_plane / etcd quorum component.',
			remediation: 'Add a Control Plane block (replicas=3 across 3 zones for production HA).'
		});
	} else {
		const cp = cpNodes[0];
		if (isProd && (cp.replicas < 3 || cp.replicas % 2 === 0)) {
			findings.push({
				ruleId: 'ARCH-CP-QUORUM',
				severity: 'critical',
				category: 'availability',
				title: 'Control Plane Single Point of Failure / Split-Brain Risk',
				detail: 'Production HA requires an odd Raft quorum of >= 3 control plane / etcd replicas.',
				remediation: 'Set control_plane replicas to 3 (or 5) distributed across >= 3 availability zones.'
			});
		} else {
			findings.push({
				ruleId: 'ARCH-CP-QUORUM',
				severity: 'pass',
				category: 'availability',
				title: 'Control Plane Quorum Satisfied',
				detail: 'Control plane replica count meets profile quorum requirements.'
			});
		}
	}

	if (workerNodes.length === 0) {
		findings.push({
			ruleId: 'ARCH-WORKERS-MISSING',
			severity: 'critical',
			category: 'availability',
			title: 'Missing Worker Compute Pool',
			detail: 'No worker_pool nodes exist to schedule Kubernetes workloads.',
			remediation: 'Add a Worker Node Pool sized across >= 2 availability zones.'
		});
	} else if (isProd && (workerNodes[0].zones < 2 || workerNodes[0].replicas < 3)) {
		findings.push({
			ruleId: 'ARCH-MULTI-AZ',
			severity: 'warning',
			category: 'availability',
			title: 'Single-AZ Worker Failure Domain',
			detail: 'Production worker pool runs in < 2 zones or < 3 nodes.',
			remediation: 'Spread worker_pool across >= 3 zones and >= 3 nodes for rolling upgrade headroom.'
		});
	} else {
		findings.push({
			ruleId: 'ARCH-MULTI-AZ',
			severity: 'pass',
			category: 'availability',
			title: 'Multi-Zone Worker Resilience',
			detail: 'Worker nodes provide fault-domain redundancy.'
		});
	}

	const privilegedFound = workloadNodes.some((w) => w.pssProfile === 'privileged');
	const missingPdb = isProd && workloadNodes.some((w) => !w.hasPdb || w.replicas < 2);

	if (privilegedFound) {
		findings.push({
			ruleId: 'ARCH-PSS-PRIVILEGED',
			severity: 'critical',
			category: 'security',
			title: 'Privileged Pod Security Profile Detected',
			detail: 'Workload permits privileged containers outside an isolated CKS sandbox.',
			remediation: "Enforce Pod Security Standards 'restricted' with runAsNonRoot."
		});
	}
	if (missingPdb) {
		findings.push({
			ruleId: 'ARCH-WORKLOAD-PDB',
			severity: 'warning',
			category: 'availability',
			title: 'Production Workload Lacks HA Replicas or PDB',
			detail: 'Critical workloads need replicas >= 2 and a PodDisruptionBudget to survive node drains.',
			remediation: 'Enable PodDisruptionBudget and replicas >= 2 on production workloads.'
		});
	}

	if (ingressNodes.length > 0 && netPolNodes.length === 0) {
		findings.push({
			ruleId: 'ARCH-NETPOL-GAP',
			severity: 'critical',
			category: 'security',
			title: 'Exposed Ingress Without Zero-Trust NetworkPolicy',
			detail: 'Public ingress/Gateway routes traffic without default-deny NetworkPolicy segmentation.',
			remediation: 'Add a NetworkPolicy Guard enforcing default-deny ingress/egress + CoreDNS UDP/TCP 53.'
		});
	} else if (netPolNodes.length > 0) {
		findings.push({
			ruleId: 'ARCH-NETPOL-GAP',
			severity: 'pass',
			category: 'security',
			title: 'Zero-Trust NetworkPolicy Enforced',
			detail: 'Lateral pod movement is constrained via NetworkPolicy.'
		});
	}

	if (design.profile === 'regulated_pci' && kmsNodes.length === 0) {
		findings.push({
			ruleId: 'ARCH-KMS-MISSING',
			severity: 'critical',
			category: 'security',
			title: 'Regulated Profile Missing KMSv2 Secret Encryption',
			detail: 'Regulated architectures must encrypt Kubernetes Secrets at rest in etcd via KMSv2.',
			remediation: 'Add a KMSv2 Envelope Encryption node protecting etcd Secrets.'
		});
	}

	if (isProd && obsNodes.length === 0) {
		findings.push({
			ruleId: 'ARCH-OBS-MISSING',
			severity: 'warning',
			category: 'observability',
			title: 'No Telemetry / Observability Stack',
			detail: 'Production clusters need Prometheus + OpenTelemetry metrics/alerts for SLI error budgets.',
			remediation: 'Add an Observability (Prometheus + OTel) component linked to workloads.'
		});
	}

	if (storageNodes.length > 0 && storageNodes[0].zones < 2 && isProd) {
		findings.push({
			ruleId: 'ARCH-STORAGE-AZ',
			severity: 'warning',
			category: 'availability',
			title: 'Single-Zone Storage Snapshot Risk',
			detail: 'CSI Storage backups should span multi-AZ or object storage snapshots.',
			remediation: 'Set storage zones >= 2 or attach off-cluster backup destination.'
		});
	}

	if (design.nodes.length > 1) {
		const connected = new Set<string>();
		for (const e of design.edges) {
			if (nodeIds.has(e.source) && nodeIds.has(e.target)) {
				connected.add(e.source);
				connected.add(e.target);
			}
		}
		if (design.nodes.some((n) => !connected.has(n.id))) {
			findings.push({
				ruleId: 'ARCH-ORPHAN-NODES',
				severity: 'warning',
				category: 'topology',
				title: 'Disconnected Architecture Components',
				detail: 'One or more architecture blocks have zero graph edges defining trust/data flow.',
				remediation: 'Connect isolated components cleanly in the graph canvas.'
			});
		}
	}

	let score = 100;
	let hasCritical = false;
	for (const f of findings) {
		if (f.severity === 'critical') {
			score -= 25;
			hasCritical = true;
		} else if (f.severity === 'warning') {
			score -= 10;
		}
	}
	score = Math.max(0, score);

	return {
		score,
		productionReady: !hasCritical && score >= 80 && design.nodes.length >= 3,
		totalCpuCores: Number(totalCpuCores.toFixed(1)),
		totalMemoryGi: Number(totalMemoryGi.toFixed(1)),
		estimatedMonthlyUsd: Math.round(totalCpuCores * 28 + totalMemoryGi * 4),
		findings
	};
}

export function exportKubernetesYaml(design: ArchitectureDesign): string {
	const nsSlug = design.id
		.toLowerCase()
		.replace(/[^a-z0-9-]+/g, '-')
		.replace(/(^-|-$)/g, '') || 'kea-arch';

	const docs: string[] = [
		`apiVersion: v1
kind: Namespace
metadata:
  name: ${nsSlug}
  labels:
    pod-security.kubernetes.io/enforce: restricted
    pod-security.kubernetes.io/warn: restricted`
	];

	const workloads = design.nodes.filter((n) => n.kind === 'workload');
	for (const w of workloads) {
		const slug = w.label
			.toLowerCase()
			.replace(/[^a-z0-9]+/g, '-')
			.replace(/(^-|-$)/g, '') || 'app';
		const replicas = Math.max(1, w.replicas);
		docs.push(`apiVersion: apps/v1
kind: Deployment
metadata:
  name: ${slug}
  namespace: ${nsSlug}
spec:
  replicas: ${replicas}
  selector:
    matchLabels:
      app: ${slug}
  template:
    metadata:
      labels:
        app: ${slug}
    spec:
      securityContext:
        runAsNonRoot: true
        seccompProfile:
          type: RuntimeDefault
      containers:
        - name: ${slug}
          image: nginxinc/nginx-unprivileged:1.27-alpine
          securityContext:
            allowPrivilegeEscalation: false
            capabilities:
              drop: ["ALL"]
          resources:
            requests:
              cpu: "100m"
              memory: "128Mi"
            limits:
              cpu: "${Math.max(1, Math.round(w.cpuCores * 1000))}m"
              memory: "${Math.max(128, Math.round(w.memoryGi * 1024))}Mi"`);

		if (w.hasPdb && replicas >= 2) {
			docs.push(`apiVersion: policy/v1
kind: PodDisruptionBudget
metadata:
  name: ${slug}-pdb
  namespace: ${nsSlug}
spec:
  minAvailable: 1
  selector:
    matchLabels:
      app: ${slug}`);
		}
	}

	if (design.nodes.some((n) => n.kind === 'network_policy')) {
		docs.push(`apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: default-deny-with-dns
  namespace: ${nsSlug}
spec:
  podSelector: {}
  policyTypes: [Ingress, Egress]
  egress:
    - to:
        - namespaceSelector:
            matchLabels:
              kubernetes.io/metadata.name: kube-system
          podSelector:
            matchLabels:
              k8s-app: kube-dns
      ports:
        - protocol: UDP
          port: 53
        - protocol: TCP
          port: 53`);
	}

	return docs.join('\n---\n') + '\n';
}

export const REFERENCE_BLUEPRINTS: ReferenceBlueprint[] = [
	{
		id: 'saas-ha-multiaz',
		title: 'Multi-AZ Production SaaS Platform',
		industry: 'Cloud SaaS',
		summary:
			'3-node HA control plane quorum, 3-AZ workers, Gateway API ingress, zero-trust NetworkPolicies, PDBs, and Prometheus/OTel.',
		certDomains: ['CKA', 'CKAD'],
		design: {
			id: 'saas-ha-multiaz',
			title: 'Multi-AZ Production SaaS Platform',
			profile: 'ha_production',
			description: 'Resilient multi-AZ topology eliminating single points of failure across control plane and workers.',
			nodes: [
				{ id: 'cp', kind: 'control_plane', label: 'HA Control Plane + etcd', replicas: 3, zones: 3, cpuCores: 4, memoryGi: 16, x: 40, y: 40 },
				{ id: 'ing', kind: 'ingress', label: 'Gateway API + TLS', replicas: 2, zones: 2, cpuCores: 1, memoryGi: 2, x: 40, y: 200 },
				{ id: 'netpol', kind: 'network_policy', label: 'Default-Deny NetworkPolicy', replicas: 1, zones: 3, cpuCores: 0.1, memoryGi: 0.2, x: 320, y: 200 },
				{ id: 'app', kind: 'workload', label: 'Checkout Stateless API', replicas: 3, zones: 3, cpuCores: 2, memoryGi: 4, pssProfile: 'restricted', hasPdb: true, x: 320, y: 40 },
				{ id: 'workers', kind: 'worker_pool', label: 'Worker Nodes Pool', replicas: 3, zones: 3, cpuCores: 8, memoryGi: 32, x: 600, y: 40 },
				{ id: 'obs', kind: 'observability', label: 'Prometheus + OpenTelemetry', replicas: 2, zones: 2, cpuCores: 2, memoryGi: 8, x: 600, y: 200 }
			],
			edges: [
				{ id: 'e1', source: 'ing', target: 'netpol', label: 'TLS Terminate' },
				{ id: 'e2', source: 'netpol', target: 'app', label: 'Port 8080' },
				{ id: 'e3', source: 'cp', target: 'workers', label: 'Watch/Schedule' },
				{ id: 'e4', source: 'app', target: 'workers', label: 'Runs On' },
				{ id: 'e5', source: 'app', target: 'obs', label: 'OTLP /metrics' }
			]
		}
	},
	{
		id: 'fintech-zero-trust-cks',
		title: 'Regulated FinTech Zero-Trust Cluster (CKS)',
		industry: 'Financial Services',
		summary: 'KMSv2 envelope secret encryption, strict PSS restricted namespaces, multi-AZ CSI encryption, and mTLS segmentation.',
		certDomains: ['CKS', 'KCSA', 'CKA'],
		design: {
			id: 'fintech-zero-trust-cks',
			title: 'Regulated FinTech Zero-Trust Cluster (CKS)',
			profile: 'regulated_pci',
			description: 'PCI-aligned hardened Kubernetes architecture encrypting Secrets with KMSv2 and denying lateral movement.',
			nodes: [
				{ id: 'cp', kind: 'control_plane', label: 'Hardened Control Plane', replicas: 3, zones: 3, cpuCores: 4, memoryGi: 16, x: 40, y: 40 },
				{ id: 'kms', kind: 'kms_secrets', label: 'KMSv2 Envelope Provider', replicas: 2, zones: 2, cpuCores: 0.5, memoryGi: 1, x: 40, y: 200 },
				{ id: 'ing', kind: 'ingress', label: 'mTLS WAF Ingress', replicas: 2, zones: 2, cpuCores: 2, memoryGi: 4, x: 300, y: 40 },
				{ id: 'netpol', kind: 'network_policy', label: 'Zero-Trust L4/L7 Policy', replicas: 1, zones: 3, cpuCores: 0.2, memoryGi: 0.5, x: 300, y: 200 },
				{ id: 'ledger', kind: 'workload', label: 'Ledger Core (Restricted)', replicas: 3, zones: 3, cpuCores: 2, memoryGi: 8, pssProfile: 'restricted', hasPdb: true, x: 560, y: 40 },
				{ id: 'store', kind: 'storage', label: 'Encrypted Multi-AZ CSI', replicas: 2, zones: 3, cpuCores: 1, memoryGi: 4, x: 560, y: 200 },
				{ id: 'workers', kind: 'worker_pool', label: 'Confidential Worker Pool', replicas: 3, zones: 3, cpuCores: 8, memoryGi: 32, x: 820, y: 40 },
				{ id: 'obs', kind: 'observability', label: 'Audit Logs + Falco + OTel', replicas: 2, zones: 2, cpuCores: 2, memoryGi: 8, x: 820, y: 200 }
			],
			edges: [
				{ id: 'e1', source: 'cp', target: 'kms', label: 'DEK/KEK' },
				{ id: 'e2', source: 'ing', target: 'netpol', label: 'mTLS' },
				{ id: 'e3', source: 'netpol', target: 'ledger', label: 'Strict Policy' },
				{ id: 'e4', source: 'ledger', target: 'store', label: 'Encrypted PVC' },
				{ id: 'e5', source: 'cp', target: 'workers', label: 'Control' },
				{ id: 'e6', source: 'ledger', target: 'obs', label: 'Telemetry' }
			]
		}
	},
	{
		id: 'gitops-platform-idp',
		title: 'Internal Developer Platform + GitOps Engine',
		industry: 'Platform Engineering',
		summary: 'Hub cluster with Argo CD/Flux controllers, Kyverno policy gate, HA Gateway API, and multi-AZ observability.',
		certDomains: ['CKA', 'CKAD', 'KCNA'],
		design: {
			id: 'gitops-platform-idp',
			title: 'Internal Developer Platform + GitOps Engine',
			profile: 'ha_production',
			description: 'Self-service IDP enforcing GitOps reconciliation, admission policies, and multi-tenant isolation.',
			nodes: [
				{ id: 'cp', kind: 'control_plane', label: 'Platform Control Plane', replicas: 3, zones: 3, cpuCores: 4, memoryGi: 16, x: 40, y: 40 },
				{ id: 'ing', kind: 'ingress', label: 'Platform Gateway API', replicas: 2, zones: 2, cpuCores: 1, memoryGi: 2, x: 40, y: 200 },
				{ id: 'netpol', kind: 'network_policy', label: 'Tenant Isolation Policy', replicas: 1, zones: 3, cpuCores: 0.1, memoryGi: 0.2, x: 320, y: 200 },
				{ id: 'gitops', kind: 'workload', label: 'Argo CD + Webhook', replicas: 2, zones: 2, cpuCores: 2, memoryGi: 4, pssProfile: 'restricted', hasPdb: true, x: 320, y: 40 },
				{ id: 'workers', kind: 'worker_pool', label: 'Tenant Workload Pool', replicas: 3, zones: 3, cpuCores: 8, memoryGi: 32, x: 600, y: 40 },
				{ id: 'obs', kind: 'observability', label: 'Grafana + Tempo + Prom', replicas: 2, zones: 2, cpuCores: 2, memoryGi: 8, x: 600, y: 200 }
			],
			edges: [
				{ id: 'e1', source: 'ing', target: 'netpol', label: 'OIDC Auth' },
				{ id: 'e2', source: 'netpol', target: 'gitops', label: 'Verified' },
				{ id: 'e3', source: 'cp', target: 'workers', label: 'Reconcile' },
				{ id: 'e4', source: 'gitops', target: 'workers', label: 'Deploy Apps' },
				{ id: 'e5', source: 'gitops', target: 'obs', label: 'Metrics' }
			]
		}
	},
	{
		id: 'edge-retail-k3s',
		title: 'Lightweight Edge Store Cluster (k3s)',
		industry: 'Edge / Retail',
		summary: 'Compact low-footprint single-store k3s cluster balancing tight hardware budget with local PVC persistence and NetPol.',
		certDomains: ['KCNA', 'CKA'],
		design: {
			id: 'edge-retail-k3s',
			title: 'Lightweight Edge Store Cluster (k3s)',
			profile: 'edge',
			description: 'Edge-profile topology sized for remote retail branches with local PVC buffering.',
			nodes: [
				{ id: 'cp', kind: 'control_plane', label: 'k3s Embedded Server', replicas: 1, zones: 1, cpuCores: 2, memoryGi: 4, x: 40, y: 40 },
				{ id: 'ing', kind: 'ingress', label: 'Traefik Edge Proxy', replicas: 1, zones: 1, cpuCores: 0.5, memoryGi: 1, x: 40, y: 200 },
				{ id: 'netpol', kind: 'network_policy', label: 'POS VLAN Segmentation', replicas: 1, zones: 1, cpuCores: 0.1, memoryGi: 0.1, x: 320, y: 200 },
				{ id: 'pos', kind: 'workload', label: 'Point-of-Sale Sync API', replicas: 2, zones: 1, cpuCores: 1, memoryGi: 2, pssProfile: 'restricted', hasPdb: true, x: 320, y: 40 },
				{ id: 'workers', kind: 'worker_pool', label: 'Edge Agent Nodes', replicas: 2, zones: 1, cpuCores: 4, memoryGi: 8, x: 600, y: 40 },
				{ id: 'store', kind: 'storage', label: 'Local Path Storage', replicas: 1, zones: 1, cpuCores: 0.5, memoryGi: 1, x: 600, y: 200 }
			],
			edges: [
				{ id: 'e1', source: 'ing', target: 'netpol', label: 'LAN HTTPS' },
				{ id: 'e2', source: 'netpol', target: 'pos', label: 'Allowed' },
				{ id: 'e3', source: 'pos', target: 'store', label: 'Queue Buffer' },
				{ id: 'e4', source: 'cp', target: 'workers', label: 'Local Control' }
			]
		}
	}
];

export const GUIDED_PROJECTS: GuidedArchitectureProject[] = [
	{
		id: 'proj-ha-ecommerce',
		title: 'Fix SPOF: Convert Dev Checkout into Multi-AZ HA',
		difficulty: 'intermediate',
		minScore: 90,
		requirements: [
			'Upgrade Control Plane from 1 replica to 3-node odd quorum across 3 AZs.',
			'Add a NetworkPolicy guard between Gateway Ingress and Checkout API.',
			'Ensure Worker Pool spans >= 3 AZs and Workload declares PodDisruptionBudget + >= 2 replicas.'
		],
		starterDesign: {
			id: 'proj-ha-ecommerce',
			title: 'Broken Dev Checkout (Fix to HA)',
			profile: 'ha_production',
			description: 'Starting broken prototype with control-plane SPOF, unsegmented ingress, and single-AZ compute.',
			nodes: [
				{ id: 'cp', kind: 'control_plane', label: 'Single Control Plane', replicas: 1, zones: 1, cpuCores: 2, memoryGi: 8, x: 40, y: 40 },
				{ id: 'ing', kind: 'ingress', label: 'Public Ingress', replicas: 1, zones: 1, cpuCores: 1, memoryGi: 2, x: 40, y: 200 },
				{ id: 'app', kind: 'workload', label: 'Checkout API', replicas: 1, zones: 1, cpuCores: 1, memoryGi: 2, pssProfile: 'restricted', hasPdb: false, x: 320, y: 40 },
				{ id: 'workers', kind: 'worker_pool', label: 'Single-AZ Workers', replicas: 2, zones: 1, cpuCores: 4, memoryGi: 16, x: 600, y: 40 }
			],
			edges: [
				{ id: 'e1', source: 'ing', target: 'app', label: 'Unfiltered HTTP' },
				{ id: 'e2', source: 'cp', target: 'workers', label: 'Schedule' },
				{ id: 'e3', source: 'app', target: 'workers', label: 'Runs On' }
			]
		}
	},
	{
		id: 'proj-pci-zero-trust',
		title: 'Harden FinTech Cluster to PCI Compliance',
		difficulty: 'advanced',
		minScore: 95,
		requirements: [
			'Replace privileged workload PSS profile with restricted.',
			'Add KMSv2 Secrets envelope encryption and connect it to the Control Plane.',
			'Add Observability telemetry to satisfy audit and SLI alerts.'
		],
		starterDesign: {
			id: 'proj-pci-zero-trust',
			title: 'Unhardened Payment Prototype',
			profile: 'regulated_pci',
			description: 'Fails PCI-regulated baseline due to privileged container, missing KMSv2, and no NetworkPolicy.',
			nodes: [
				{ id: 'cp', kind: 'control_plane', label: 'HA Control Plane', replicas: 3, zones: 3, cpuCores: 4, memoryGi: 16, x: 40, y: 40 },
				{ id: 'ing', kind: 'ingress', label: 'Payment Ingress', replicas: 2, zones: 2, cpuCores: 1, memoryGi: 2, x: 40, y: 200 },
				{ id: 'pay', kind: 'workload', label: 'Payment Service', replicas: 2, zones: 2, cpuCores: 2, memoryGi: 4, pssProfile: 'privileged', hasPdb: true, x: 320, y: 40 },
				{ id: 'workers', kind: 'worker_pool', label: 'Multi-AZ Workers', replicas: 3, zones: 3, cpuCores: 8, memoryGi: 32, x: 600, y: 40 }
			],
			edges: [
				{ id: 'e1', source: 'ing', target: 'pay', label: 'HTTP' },
				{ id: 'e2', source: 'cp', target: 'workers', label: 'Control' }
			]
		}
	}
];
