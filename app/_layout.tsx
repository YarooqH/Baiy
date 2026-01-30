import FontAwesome from '@expo/vector-icons/FontAwesome';
import { DarkTheme, DefaultTheme, ThemeProvider as NavigationThemeProvider } from '@react-navigation/native';
import { useFonts } from 'expo-font';
import {
  useFonts as usePlusJakartaSans,
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
} from '@expo-google-fonts/plus-jakarta-sans';
import {
  useFonts as useSpaceGrotesk,
  SpaceGrotesk_300Light,
  SpaceGrotesk_400Regular,
  SpaceGrotesk_500Medium,
  SpaceGrotesk_600SemiBold,
  SpaceGrotesk_700Bold,
} from '@expo-google-fonts/space-grotesk';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import 'react-native-reanimated';

import { DebtProvider } from '../context/DebtContext';

export {
  // Catch any errors thrown by the Layout component.
  ErrorBoundary
} from 'expo-router';

export const unstable_settings = {
  // Ensure that reloading on `/modal` keeps a back button present.
  initialRouteName: 'index',
};

// Prevent the splash screen from auto-hiding before asset loading is complete.
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [jakartaLoaded] = usePlusJakartaSans({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
  });

  const [groteskLoaded] = useSpaceGrotesk({
    SpaceGrotesk_300Light,
    SpaceGrotesk_400Regular,
    SpaceGrotesk_500Medium,
    SpaceGrotesk_600SemiBold,
    SpaceGrotesk_700Bold,
  });

  const [loaded, error] = useFonts({
    ...FontAwesome.font,
  });

  // Expo Router uses Error Boundaries to catch errors in the navigation tree.
  useEffect(() => {
    if (error) throw error;
  }, [error]);

  useEffect(() => {
    if (loaded && jakartaLoaded && groteskLoaded) {
      SplashScreen.hideAsync();
    }
  }, [loaded, jakartaLoaded, groteskLoaded]);

  if (!loaded || !jakartaLoaded || !groteskLoaded) {
    return null;
  }

  return <RootLayoutNav />;
}

import { useMaterial3Theme } from '@pchmn/expo-material3-theme';
import { MD3DarkTheme, MD3LightTheme, PaperProvider } from 'react-native-paper';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeColorsProvider } from '../context/ThemeColorsContext';
import { ThemeProvider, useThemeSettings } from '../context/ThemeContext';

function RootLayoutNav() {
  return (
    <ThemeProvider>
      <InnerLayout />
    </ThemeProvider>
  );
}

function InnerLayout() {
  const { activeScheme } = useThemeSettings();
  const { theme: material3Theme } = useMaterial3Theme();

  // Merge Material 3 dynamic colors with Paper theme
  const theme = activeScheme === 'dark'
    ? {
        ...MD3DarkTheme,
        colors: { ...MD3DarkTheme.colors, ...material3Theme.dark },
        fonts: {
          ...MD3DarkTheme.fonts,
          regular: {
            fontFamily: 'PlusJakartaSans_400Regular',
          },
          medium: {
            fontFamily: 'PlusJakartaSans_500Medium',
          },
          bold: {
            fontFamily: 'PlusJakartaSans_700Bold',
          },
        },
      }
    : {
        ...MD3LightTheme,
        colors: { ...MD3LightTheme.colors, ...material3Theme.light },
        fonts: {
          ...MD3LightTheme.fonts,
          regular: {
            fontFamily: 'PlusJakartaSans_400Regular',
          },
          medium: {
            fontFamily: 'PlusJakartaSans_500Medium',
          },
          bold: {
            fontFamily: 'PlusJakartaSans_700Bold',
          },
        },
      };

  // Log for debugging
  console.log('--- MATERIAL YOU DEBUG ---');
  console.log('Material3 Theme:', material3Theme);
  console.log('Active Scheme:', activeScheme);
  console.log('Primary Color:', theme.colors.primary);
  console.log('Font Loaded:', 'YES');
  console.log('--------------------------');

  return (
    <PaperProvider theme={theme}>
      <SafeAreaProvider>
        <ThemeColorsProvider>
          <DebtProvider>
            <NavigationThemeProvider value={activeScheme === 'dark' ? DarkTheme : DefaultTheme}>
              <Stack>
                <Stack.Screen name="index" options={{ title: 'My Debts' }} />
                <Stack.Screen name="modal" options={{ presentation: 'modal' }} />
              </Stack>
            </NavigationThemeProvider>
          </DebtProvider>
        </ThemeColorsProvider>
      </SafeAreaProvider>
    </PaperProvider>
  );
}
