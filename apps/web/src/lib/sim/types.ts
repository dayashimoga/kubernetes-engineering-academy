export type SimulatorId =
	| 'control-plane'
	| 'pod-lifecycle'
	| 'scheduler'
	| 'networking-dns'
	| 'csi-storage'
	| 'rbac-pss'
	| 'hpa-autoscaling'
	| 'rollout-recovery';

export type SimNodeState = 'idle' | 'active' | 'healthy' | 'warning' | 'error';

export interface SimNode {
	id: string;
	label: string;
	role: string;
	state: SimNodeState;
	x: number;
	y: number;
	metrics?: Record<string, string | number>;
}

export interface SimEdge {
	id: string;
	source: string;
	target: string;
	label?: string;
	animated?: boolean;
	state?: SimNodeState;
}

export interface SimFrame {
	id: string;
	title: string;
	summary: string;
	nodes: SimNode[];
	edges: SimEdge[];
	eventLog: string[];
	yamlPreview?: string;
}

export interface SimulatorMeta {
	id: SimulatorId;
	title: string;
	subtitle: string;
	category: 'Control Plane' | 'Workloads' | 'Scheduling' | 'Networking' | 'Storage' | 'Security' | 'Scaling & SRE';
	trackCode: string;
	lessonId: string;
}
