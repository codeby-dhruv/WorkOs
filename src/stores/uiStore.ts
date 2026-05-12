import { create } from 'zustand';

type Theme = 'light' | 'dark';

interface UiState {
  theme: Theme;
  search: string;
  setTheme: (_theme: Theme) => void;
  toggleTheme: () => void;
  setSearch: (_search: string) => void;
}

const storedTheme = localStorage.getItem('teamflow-theme') as Theme | null;
const initialTheme =
  storedTheme ?? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');

export const useUiStore = create<UiState>((set, get) => ({
  theme: initialTheme,
  search: '',
  setTheme: (theme) => {
    localStorage.setItem('teamflow-theme', theme);
    document.documentElement.classList.toggle('dark', theme === 'dark');
    set({ theme });
  },
  toggleTheme: () => {
    const next = get().theme === 'dark' ? 'light' : 'dark';
    localStorage.setItem('teamflow-theme', next);
    document.documentElement.classList.toggle('dark', next === 'dark');
    set({ theme: next });
  },
  setSearch: (search) => set({ search })
}));

document.documentElement.classList.toggle('dark', initialTheme === 'dark');
