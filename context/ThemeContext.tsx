import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useState } from 'react';
import { useColorScheme } from 'react-native';

type ThemeMode = 'light' | 'dark' | 'system';

interface ThemeContextType {
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
  activeScheme: 'light' | 'dark';
}

const ThemeContext = createContext<ThemeContextType>({
  themeMode: 'system',
  setThemeMode: () => {},
  activeScheme: 'light',
});

export const useThemeSettings = () => useContext(ThemeContext);

export const ThemeProvider = ({ children }: { children: React.ReactNode }) => {
  const systemScheme = useColorScheme();
  const [themeMode, setThemeModeState] = useState<ThemeMode>('system');
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem('user_theme_mode').then((saved) => {
      if (saved) {
        setThemeModeState(saved as ThemeMode);
      }
      setLoaded(true);
    });
  }, []);

  const setThemeMode = async (mode: ThemeMode) => {
    setThemeModeState(mode);
    await AsyncStorage.setItem('user_theme_mode', mode);
  };

  const activeScheme =
    themeMode === 'system'
      ? (systemScheme ?? 'light')
      : themeMode;

  if (!loaded) return null; // Or a splash screen

  return (
    <ThemeContext.Provider value={{ themeMode, setThemeMode, activeScheme }}>
      {children}
    </ThemeContext.Provider>
  );
};
