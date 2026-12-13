import { useSyncExternalStore } from 'react';

export type ThemePreference = 'light' | 'dark' | 'system';
const media = window.matchMedia('(prefers-color-scheme: dark)');
let preference: ThemePreference = 'system';
try { const saved = localStorage.getItem('pano-theme'); if (saved === 'light' || saved === 'dark') preference = saved; } catch {}
const listeners = new Set<() => void>();
function applyTheme() {
  const dark = preference === 'dark' || (preference === 'system' && media.matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
  void window.pano?.setTheme?.(preference).catch(() => {});
  listeners.forEach(listener => listener());
}
export function setTheme(value: ThemePreference) {
  preference = value;
  try { localStorage.setItem('pano-theme', value); } catch {}
  applyTheme();
}
media.addEventListener('change', applyTheme);
applyTheme();
export function useTheme() {
  return useSyncExternalStore(listener => { listeners.add(listener); return () => { listeners.delete(listener); }; }, () => preference);
}
