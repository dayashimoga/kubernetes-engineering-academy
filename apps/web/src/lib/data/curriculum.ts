import bundleData from '@kea/curriculum/v1';
import type { CurriculumBundle, LessonContent, Track } from '#lib/types/learning.ts';

const bundle = bundleData as unknown as CurriculumBundle;

export const CURRICULUM_VERSION = bundle.curriculumVersion;
export const DEFAULT_K8S_VERSION = bundle.defaultKubernetesVersion;
export const TRACKS: Track[] = bundle.tracks;
export const LESSONS: Record<string, LessonContent> = bundle.lessons;

export const TRACK_MAP = new Map<string, Track>(TRACKS.map((t) => [t.id, t]));

export function getLessonsForTrack(trackId: string): LessonContent[] {
	const track = TRACK_MAP.get(trackId);
	if (!track) return [];
	return track.lessonIds.map((id) => LESSONS[id]).filter((l): l is LessonContent => Boolean(l));
}

export function getAllLessons(): LessonContent[] {
	return TRACKS.flatMap((t) => getLessonsForTrack(t.id));
}
