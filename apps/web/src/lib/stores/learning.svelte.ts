import { getAllLessons, LESSONS, TRACKS } from '#lib/data/curriculum.ts';
import { loadOfflineProgress, saveOfflineProgress } from '#lib/stores/offline.ts';
import { enqueueProgressEvent, flushPendingSyncQueue, loadPendingSyncQueue } from '#lib/stores/offline-sync.ts';
import type { LearningMode, WorkspaceLayout } from '#lib/types/learning.ts';

const MODE_KEY = 'kea.learningMode';
const LAYOUT_KEY = 'kea.workspaceLayout';
const COMPLETED_KEY = 'kea.completedLessons';

export function calculateMasteryPercentage(completedIds: string[], totalCount: number): number {
	if (totalCount <= 0) return 0;
	const validCount = new Set(completedIds.filter((id) => Boolean(LESSONS[id]))).size;
	return Math.round((validCount / totalCount) * 100);
}

export function getUnmetPrerequisites(lessonId: string, completedIds: string[]): string[] {
	const lesson = LESSONS[lessonId];
	if (!lesson) return [];
	const done = new Set(completedIds);
	return lesson.prerequisites.filter((pre) => !done.has(pre));
}

export function getNextRecommendedLessonId(completedIds: string[]): string {
	const done = new Set(completedIds);
	const all = getAllLessons();
	const next = all.find((lesson) => !done.has(lesson.id));
	return next ? next.id : (all[0]?.id ?? 'l0-linux-namespaces');
}

class LearningState {
	mode = $state<LearningMode>('guided');
	layout = $state<WorkspaceLayout>('split');
	completedIds = $state<string[]>([]);
	mobileDrawerOpen = $state<boolean>(false);
	desktopSidebarOpen = $state<boolean>(true);
	searchOpen = $state<boolean>(false);
	pendingSyncCount = $state<number>(0);
	isOffline = $state<boolean>(false);
	private syncBound = false;

	totalLessons = $derived(getAllLessons().length);
	masteryPercent = $derived(calculateMasteryPercentage(this.completedIds, this.totalLessons));
	nextLessonId = $derived(getNextRecommendedLessonId(this.completedIds));

	init(): void {
		if (typeof window === 'undefined') return;
		try {
			const savedMode = window.localStorage.getItem(MODE_KEY);
			if (savedMode === 'guided' || savedMode === 'explore' || savedMode === 'challenge') {
				this.mode = savedMode;
			}
			const savedLayout = window.localStorage.getItem(LAYOUT_KEY);
			if (
				savedLayout === 'narrative' ||
				savedLayout === 'diagram' ||
				savedLayout === 'split' ||
				savedLayout === 'lab'
			) {
				this.layout = savedLayout;
			}
			const rawCompleted = window.localStorage.getItem(COMPLETED_KEY);
			if (rawCompleted) {
				const parsed: unknown = JSON.parse(rawCompleted);
				if (Array.isArray(parsed)) {
					this.completedIds = parsed.filter((id): id is string => typeof id === 'string' && Boolean(LESSONS[id]));
				}
			}
		} catch {
			// Ignore malformed storage
		}
		void loadOfflineProgress().then((snap) => {
			if (snap && snap.completedIds.length > this.completedIds.length) {
				this.completedIds = snap.completedIds.filter((id) => Boolean(LESSONS[id]));
			}
		});
		this.pendingSyncCount = loadPendingSyncQueue().length;
		this.isOffline = !window.navigator.onLine;
		if (!this.syncBound) {
			this.syncBound = true;
			window.addEventListener('online', () => {
				this.isOffline = false;
				void this.syncPendingQueue();
			});
			window.addEventListener('offline', () => {
				this.isOffline = true;
			});
		}
		if (window.navigator.onLine && this.pendingSyncCount > 0) {
			void this.syncPendingQueue();
		}
	}

	async syncPendingQueue(): Promise<void> {
		const res = await flushPendingSyncQueue();
		this.pendingSyncCount = res.remaining;
	}

	private persistOffline(): void {
		void saveOfflineProgress({
			id: 'learner',
			completedIds: [...this.completedIds],
			mode: this.mode,
			layout: this.layout,
			updatedAt: new Date().toISOString()
		});
	}

	setMode(next: LearningMode): void {
		this.mode = next;
		try {
			if (typeof window !== 'undefined') window.localStorage.setItem(MODE_KEY, next);
		} catch {
			// Ignore
		}
		this.persistOffline();
	}

	setLayout(next: WorkspaceLayout): void {
		this.layout = next;
		try {
			if (typeof window !== 'undefined') window.localStorage.setItem(LAYOUT_KEY, next);
		} catch {
			// Ignore
		}
		this.persistOffline();
	}

	toggleCompleted(lessonId: string): boolean {
		if (!LESSONS[lessonId]) return false;
		const exists = this.completedIds.includes(lessonId);
		this.completedIds = exists
			? this.completedIds.filter((id) => id !== lessonId)
			: [...this.completedIds, lessonId];
		try {
			if (typeof window !== 'undefined') {
				window.localStorage.setItem(COMPLETED_KEY, JSON.stringify(this.completedIds));
			}
		} catch {
			// Ignore
		}
		this.persistOffline();
		const queued = enqueueProgressEvent(
			lessonId,
			this.mode,
			exists ? 'in_progress' : 'completed',
			exists ? 50 : 100
		);
		this.pendingSyncCount = queued.length;
		if (typeof window !== 'undefined' && window.navigator?.onLine !== false) {
			void this.syncPendingQueue();
		}
		return !exists;
	}

	isCompleted(lessonId: string): boolean {
		return this.completedIds.includes(lessonId);
	}

	trackProgress(trackId: string): { completed: number; total: number } {
		const track = TRACKS.find((t) => t.id === trackId);
		if (!track) return { completed: 0, total: 0 };
		const completed = track.lessonIds.filter((id) => this.completedIds.includes(id)).length;
		return { completed, total: track.lessonIds.length };
	}
}

export const learningState = new LearningState();
