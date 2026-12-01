import { error } from '@sveltejs/kit';
import { LESSONS, TRACK_MAP } from '#lib/data/curriculum.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = ({ params }) => {
	const lesson = LESSONS[params.lessonId];
	if (!lesson) {
		error(404, `Lesson "${params.lessonId}" not found`);
	}
	const track = TRACK_MAP.get(lesson.trackId);
	return {
		lesson,
		track
	};
};
