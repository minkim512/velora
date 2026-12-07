import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/plus-jakarta-sans';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Platform, View, ViewStyle } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from '@/lib/auth';
import { DraftProvider } from '@/lib/draft';
import { color } from '@/lib/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

const web = Platform.OS === 'web';
const outer: ViewStyle = { flex: 1, backgroundColor: web ? color.canvas : color.surface };
const inner: ViewStyle = web
  ? { flex: 1, width: '100%', maxWidth: 480, alignSelf: 'center', backgroundColor: color.surface, borderLeftWidth: 1, borderRightWidth: 1, borderColor: color.border }
  : { flex: 1 };

export default function RootLayout() {
  const [loaded, fontError] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });

  useEffect(() => {
    if (loaded || fontError) SplashScreen.hideAsync().catch(() => {});
  }, [loaded, fontError]);

  // If fonts fail to load (offline, blocked CDN) the app still renders with system fonts.
  if (!loaded && !fontError) return null;

  return (
    <SafeAreaProvider>
      <AuthProvider>
        <DraftProvider>
          <StatusBar style="dark" />
          {/* On desktop browsers the app is shown as a centered phone-width column. */}
          <View style={outer}>
            <View style={inner}>
              <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.surface } }} />
            </View>
          </View>
        </DraftProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
