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

export interface SearchDocument {
	id: string;
	kind: 'track' | 'lesson' | 'command' | 'concept' | 'yaml' | 'diagram';
	title: string;
	subtitle: string;
	href: string;
	keywords: string[];
}
