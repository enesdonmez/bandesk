import { Monitor, Moon, Sun } from 'lucide-react';
import { setTheme, useTheme, type ThemePreference } from './theme';
export function ThemePicker() {
  const theme = useTheme();
  return <div className="theme-picker" role="group" aria-label="Görünüm teması">
    {([{ value: 'light', title: 'Açık tema', Icon: Sun }, { value: 'dark', title: 'Koyu tema', Icon: Moon }, { value: 'system', title: 'Sistem teması', Icon: Monitor }] as const).map(({ value, title, Icon }) =>
      <button key={value} title={title} aria-label={title} aria-pressed={theme === value} onClick={() => setTheme(value as ThemePreference)}><Icon size={15}/></button>)}
  </div>;
}
