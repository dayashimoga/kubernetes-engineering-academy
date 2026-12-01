export type LearningMode = 'guided' | 'explore' | 'challenge';

export type WorkspaceLayout = 'narrative' | 'diagram' | 'split' | 'lab';

export type CertCode = 'KCNA' | 'KCSA' | 'CKAD' | 'CKA' | 'CKS';

export type TrackLevel = 'Beginner' | 'Intermediate' | 'Advanced' | 'Expert';

export interface LessonModeGuide {
	summary: string;
	steps: string[];
	hints: string[];
}

export interface LessonDiagramStep {
	id: string;
	title: string;
	caption: string;
	activeNodes: string[];
	yamlHighlight?: string;
}

export interface KnowledgeCheckQuestion {
	id: string;
	prompt: string;
	options: string[];
	correctIndex: number;
	explanation: string;
}

export interface LessonContent {
	id: string;
	trackId: string;
	title: string;
	subtitle: string;
	estimatedMinutes: number;
	kubernetesVersion: string;
	prerequisites: string[];
	certDomains: CertCode[];
	learningObjectives?: string[];
	commands: string[];
	concepts: string[];
	narrativeBlocks: {
		heading: string;
		body: string;
	}[];
	yamlSnippet: {
		filename: string;
		code: string;
		isKubernetesManifest?: boolean;
	};
	diagram: {
		title: string;
		description: string;
		nodes: { id: string; label: string; role: string }[];
		steps: LessonDiagramStep[];
	};
	modes: Record<LearningMode, LessonModeGuide>;
	checks?: KnowledgeCheckQuestion[];
	hasRealLab: boolean;
	officialRefs: { label: string; url: string }[];
}

export interface Track {
	id: string;
	code: string;
	title: string;
	level: TrackLevel;
	summary: string;
	certDomains: CertCode[];
	prerequisites: string[];
	lessonIds: string[];
}

export interface CurriculumBundle {
	schemaVersion: '1.0.0';
	curriculumVersion: string;
	defaultKubernetesVersion: string;
	tracks: Track[];
	lessons: Record<string, LessonContent>;
}

export type ScenarioCategory =
	| 'troubleshooting'
	| 'networking'
	| 'storage'
	| 'security'
	| 'sre'
	| 'performance'
	| 'dr'
	| 'multi-cluster';

export type ScenarioDifficulty = 'beginner' | 'intermediate' | 'advanced' | 'expert';

export type ScenarioRuntime = 'local_kind' | 'remote_isolated';

export type ScenarioAssertionType =
	| 'kubernetes_endpoints_nonempty'
	| 'kubernetes_pods_ready'
	| 'kubernetes_pvc_bound'
	| 'kubernetes_rbac_can_i'
	| 'pod_http_probe'
	| 'kubernetes_object_exists';

export interface ScenarioManifest {
	filename: string;
	yaml: string;
}

export interface ScenarioFaultInjector {
	id: string;
	type: 'manifest_patch' | 'network_policy' | 'rbac_break' | 'quota_pressure' | 'taint_mismatch';
	description: string;
	filename: string;
	yaml: string;
}

export interface ScenarioAssertion {
	id: string;
	type: ScenarioAssertionType;
	title: string;
	namespace: string;
	resourceName: string;
	selector?: string;
	expectedValue?: string;
}

export interface ScenarioDefinition {
	id: string;
	version: string;
	title: string;
	category: ScenarioCategory;
	difficulty: ScenarioDifficulty;
	runtime: ScenarioRuntime;
	estimatedMinutes: number;
	certDomains: CertCode[];
	relatedLessonIds: string[];
	symptoms: string[];
	initialTelemetry: string;
	setupManifests: ScenarioManifest[];
	faultInjectors: ScenarioFaultInjector[];
	hints: string[];
	assertions: ScenarioAssertion[];
	postMortem: string;
	officialRefs: { label: string; url: string }[];
}

export interface ScenarioCatalog {
	schemaVersion: '1.0.0';
	catalogVersion: string;
	scenarios: ScenarioDefinition[];
}

export interface SearchDocument {
	id: string;
	kind: 'track' | 'lesson' | 'command' | 'concept' | 'yaml' | 'diagram' | 'scenario' | 'studio';
	title: string;
	subtitle: string;
	href: string;
	keywords: string[];
}

export type ArchNodeKind =
	| 'control_plane'
	| 'worker_pool'
	| 'ingress'
	| 'workload'
	| 'network_policy'
	| 'storage'
	| 'observability'
	| 'kms_secrets';

export interface ArchNode {
	id: string;
	kind: ArchNodeKind;
	label: string;
	replicas: number;
	zones: number;
	cpuCores: number;
	memoryGi: number;
	pssProfile?: 'restricted' | 'baseline' | 'privileged';
	hasPdb?: boolean;
	x: number;
	y: number;
}

export interface ArchEdge {
	id: string;
	source: string;
	target: string;
	label?: string;
}

export interface ArchitectureDesign {
	id: string;
	title: string;
	profile: 'dev' | 'ha_production' | 'regulated_pci' | 'edge';
	description: string;
	nodes: ArchNode[];
	edges: ArchEdge[];
	isPortfolioPublic?: boolean;
	updatedAt?: string;
}

export interface ArchValidationFinding {
	ruleId: string;
	severity: 'critical' | 'warning' | 'pass';
	category: 'availability' | 'security' | 'observability' | 'topology';
	title: string;
	detail: string;
	remediation?: string;
}

export interface ArchValidationReport {
	score: number;
	productionReady: boolean;
	totalCpuCores: number;
	totalMemoryGi: number;
	estimatedMonthlyUsd: number;
	findings: ArchValidationFinding[];
}

export interface ReferenceBlueprint {
	id: string;
	title: string;
	industry: string;
	summary: string;
	certDomains: CertCode[];
	design: ArchitectureDesign;
}

export interface GuidedArchitectureProject {
	id: string;
	title: string;
	difficulty: ScenarioDifficulty;
	requirements: string[];
	starterDesign: ArchitectureDesign;
	minScore: number;
}
