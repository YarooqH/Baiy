import React, { createContext, useContext } from 'react';
import { MD3Theme, useTheme } from 'react-native-paper';

const ThemeColorsContext = createContext<MD3Theme['colors'] | null>(null);

export const useThemeColors = () => {
  const ctx = useContext(ThemeColorsContext);
  if (!ctx) {
    // Fallback if not wrapped
    const { colors } = useTheme();
    return colors;
  }
  return ctx;
};

export const ThemeColorsProvider = ({ children }: { children: React.ReactNode }) => {
  const { colors } = useTheme();
  return (
    <ThemeColorsContext.Provider value={colors}>
      {children}
    </ThemeColorsContext.Provider>
  );
};
