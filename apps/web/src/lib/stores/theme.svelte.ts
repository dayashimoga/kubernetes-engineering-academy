export type Theme = 'light' | 'dark';

const STORAGE_KEY = 'kea.theme';

export function resolveInitialTheme(
	storage: Pick<Storage, 'getItem'> | null,
	prefersDark: boolean
): Theme {
	try {
		const saved = storage?.getItem(STORAGE_KEY);
		if (saved === 'light' || saved === 'dark') return saved;
	} catch {
		// Ignore restricted storage access
	}
	return prefersDark ? 'dark' : 'light';
}

export function applyThemeToDocument(theme: Theme): void {
	if (typeof document === 'undefined') return;
	document.documentElement.setAttribute('data-theme', theme);
	const meta = document.querySelector('meta[name="theme-color"]');
	if (meta) {
		meta.setAttribute('content', theme === 'dark' ? '#090D16' : '#F8FAFC');
	}
}

class ThemeState {
	current = $state<Theme>('dark');

	init(): void {
		if (typeof window === 'undefined') return;
		const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
		this.current = resolveInitialTheme(window.localStorage, prefersDark);
		applyThemeToDocument(this.current);
	}

	set(next: Theme): void {
		this.current = next;
		applyThemeToDocument(next);
		try {
			if (typeof window !== 'undefined') {
				window.localStorage.setItem(STORAGE_KEY, next);
			}
		} catch {
			// Ignore storage quota errors
		}
	}

	toggle(): Theme {
		const next: Theme = this.current === 'dark' ? 'light' : 'dark';
		this.set(next);
		return next;
	}
}

export const themeState = new ThemeState();
