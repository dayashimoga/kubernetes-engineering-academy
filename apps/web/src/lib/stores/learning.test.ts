import { describe, expect, it, beforeEach } from 'vitest';
import { getAllLessons, LESSONS, TRACKS, TRACK_MAP } from '#lib/data/curriculum.ts';
import {
	calculateMasteryPercentage,
	getNextRecommendedLessonId,
	getUnmetPrerequisites,
	learningState
} from './learning.svelte';

describe('Curriculum DAG & integrity', () => {
	it('covers all 11 tracks T0 through T10 with valid lesson references', () => {
		expect(TRACKS).toHaveLength(11);
		for (const track of TRACKS) {
			expect(track.lessonIds.length).toBeGreaterThan(0);
			for (const lid of track.lessonIds) {
				expect(LESSONS[lid]).toBeDefined();
				expect(LESSONS[lid].trackId).toBe(track.id);
			}
			for (const prereqTrack of track.prerequisites) {
				expect(TRACK_MAP.has(prereqTrack)).toBe(true);
			}
		}
	});

	it('has an acyclic lesson prerequisite DAG with valid official refs', () => {
		const lessons = getAllLessons();
		const visiting = new Set<string>();
		const visited = new Set<string>();

		function dfs(id: string): void {
			if (visited.has(id)) return;
			expect(visiting.has(id)).toBe(false);
			visiting.add(id);
			const lesson = LESSONS[id];
			expect(lesson).toBeDefined();
			expect(lesson.officialRefs.length).toBeGreaterThan(0);
			for (const pre of lesson.prerequisites) {
				expect(LESSONS[pre]).toBeDefined();
				dfs(pre);
			}
			visiting.delete(id);
			visited.add(id);
		}

		for (const l of lessons) {
			dfs(l.id);
		}
	});
});

describe('learningState store', () => {
	beforeEach(() => {
		window.localStorage.clear();
		learningState.completedIds = [];
		learningState.setMode('guided');
		learningState.setLayout('split');
	});

	it('computes mastery percentage and unmet prerequisites accurately', () => {
		expect(calculateMasteryPercentage([], 12)).toBe(0);
		expect(calculateMasteryPercentage(['l0-linux-namespaces', 'unknown'], 12)).toBe(8);
		expect(getUnmetPrerequisites('l0-packet-dns-basics', [])).toEqual(['l0-linux-namespaces']);
		expect(getUnmetPrerequisites('l0-packet-dns-basics', ['l0-linux-namespaces'])).toEqual([]);
	});

	it('persists mode, layout, and lesson completion in localStorage', () => {
		learningState.setMode('challenge');
		learningState.setLayout('diagram');
		expect(learningState.toggleCompleted('l0-linux-namespaces')).toBe(true);
		expect(learningState.isCompleted('l0-linux-namespaces')).toBe(true);
		expect(getNextRecommendedLessonId(learningState.completedIds)).toBe('l0-packet-dns-basics');

		learningState.completedIds = [];
		learningState.init();
		expect(learningState.mode).toBe('challenge');
		expect(learningState.layout).toBe('diagram');
		expect(learningState.isCompleted('l0-linux-namespaces')).toBe(true);
	});
});
