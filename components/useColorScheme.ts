import { useThemeSettings } from '../context/ThemeContext';

export function useColorScheme() {
  const { activeScheme } = useThemeSettings();
  return activeScheme;
}
