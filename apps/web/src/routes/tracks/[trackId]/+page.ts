import { error } from '@sveltejs/kit';
import { getLessonsForTrack, TRACK_MAP } from '#lib/data/curriculum.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = ({ params }) => {
	const track = TRACK_MAP.get(params.trackId);
	if (!track) {
		error(404, `Track "${params.trackId}" not found`);
	}
	return {
		track,
		lessons: getLessonsForTrack(track.id)
	};
};
