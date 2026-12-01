import { describe, expect, it, beforeEach } from 'vitest';
import { applyThemeToDocument, resolveInitialTheme, themeState } from './theme.svelte';

describe('themeState', () => {
	beforeEach(() => {
		window.localStorage.clear();
		document.documentElement.removeAttribute('data-theme');
	});

	it('resolves stored theme before OS preference', () => {
		const mockStorage = { getItem: () => 'light' };
		expect(resolveInitialTheme(mockStorage, true)).toBe('light');
	});

	it('falls back to OS preference when storage is empty or invalid', () => {
		const emptyStorage = { getItem: () => null };
		const invalidStorage = { getItem: () => 'sepia' };
		expect(resolveInitialTheme(emptyStorage, true)).toBe('dark');
		expect(resolveInitialTheme(invalidStorage, false)).toBe('light');
	});

	it('toggles theme and persists to localStorage and document attribute', () => {
		themeState.set('dark');
		expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
		expect(window.localStorage.getItem('kea.theme')).toBe('dark');

		const next = themeState.toggle();
		expect(next).toBe('light');
		expect(themeState.current).toBe('light');
		expect(document.documentElement.getAttribute('data-theme')).toBe('light');
		expect(window.localStorage.getItem('kea.theme')).toBe('light');
	});

	it('updates theme-color meta tag when applying theme', () => {
		const meta = document.createElement('meta');
		meta.setAttribute('name', 'theme-color');
		document.head.appendChild(meta);

		applyThemeToDocument('light');
		expect(meta.getAttribute('content')).toBe('#F8FAFC');
		applyThemeToDocument('dark');
		expect(meta.getAttribute('content')).toBe('#090D16');

		meta.remove();
	});
});
