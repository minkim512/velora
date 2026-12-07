import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Briefcase, Sparkles } from 'lucide-react-native';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, TextInput, View } from 'react-native';
import { Button, ErrorNote, Screen, T, styles } from '@/components/ui';
import { ApiError } from '@/lib/api';
import { DEMO, useAuth } from '@/lib/auth';
import { color, font, radius, space } from '@/lib/theme';

const HERO = 'https://images.unsplash.com/photo-1560066984-138dadb4c035?w=1200&q=70&auto=format&fit=crop';

export default function Login() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const go = async (key: string, fn: () => Promise<{ role: string }>) => {
    setBusy(key);
    setError(null);
    try {
      const u = await fn();
      if (u.role === 'ADMIN') {
        setError('Admins use the web console at /admin.');
        return;
      }
      router.replace(u.role === 'PROVIDER' ? '/today' : '/home');
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Something went wrong.');
    } finally {
      setBusy(null);
    }
  };

  return (
    <Screen pad={false} edges={[]}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Image source={HERO} style={{ width: '100%', height: 260 }} contentFit="cover" />
        <View style={{ padding: space.xl, gap: space.xl, marginTop: -24, backgroundColor: color.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24 }}>
          <View style={[styles.row, { gap: 10 }]}>
            <View style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: color.brand, alignItems: 'center', justifyContent: 'center' }}>
              <T v="h3" c={color.onBrand}>V</T>
            </View>
            <T v="h2">Velora</T>
          </View>
          <View style={{ gap: 6 }}>
            <T v="h1">Book beauty & wellness in seconds</T>
            <T c={color.textSecondary}>Salons, barbers, nails and spas near you — real-time availability, instant confirmation.</T>
          </View>

          <View style={{ gap: 10 }}>
            <T v="overline" c={color.textTertiary}>TRY THE DEMO</T>
            <Pressable onPress={() => go('c', () => login(DEMO.customer.email, DEMO.customer.password))} style={({ pressed }) => [styles.card, styles.row, { opacity: pressed ? 0.85 : 1 }]}>
              <View style={{ width: 40, height: 40, borderRadius: 10, backgroundColor: color.brandSubtle, alignItems: 'center', justifyContent: 'center' }}><Sparkles size={20} color={color.brand} /></View>
              <View style={{ flex: 1 }}><T v="bodyStrong">Continue as a customer</T><T v="caption" c={color.textSecondary}>Alex · browse, book and manage visits</T></View>
              {busy === 'c' ? <T v="caption" c={color.textBrand}>Signing in…</T> : null}
            </Pressable>
            <Pressable onPress={() => go('p', () => login(DEMO.pro.email, DEMO.pro.password))} style={({ pressed }) => [styles.card, styles.row, { opacity: pressed ? 0.85 : 1 }]}>
              <View style={{ width: 40, height: 40, borderRadius: 10, backgroundColor: color.accentSubtle, alignItems: 'center', justifyContent: 'center' }}><Briefcase size={20} color={color.accentText} /></View>
              <View style={{ flex: 1 }}><T v="bodyStrong">Continue as a professional</T><T v="caption" c={color.textSecondary}>Emma · requests, calendar and earnings</T></View>
              {busy === 'p' ? <T v="caption" c={color.textBrand}>Signing in…</T> : null}
            </Pressable>
          </View>

          <View style={{ gap: 10 }}>
            <T v="overline" c={color.textTertiary}>{mode === 'login' ? 'OR SIGN IN' : 'CREATE AN ACCOUNT'}</T>
            {mode === 'register' && <Field placeholder="Full name" value={name} onChangeText={setName} />}
            <Field placeholder="Email" value={email} onChangeText={setEmail} keyboardType="email-address" />
            <Field placeholder="Password" value={password} onChangeText={setPassword} secure />
            {error && <ErrorNote message={error} />}
            <Button
              size="l"
              full
              label={mode === 'login' ? 'Sign in' : 'Create account'}
              loading={busy === 'f'}
              disabled={!email || !password || (mode === 'register' && !name)}
              onPress={() => go('f', () => (mode === 'login' ? login(email, password) : register(name, email, password)))}
            />
            <Pressable onPress={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(null); }}>
              <T v="bodyStrong" c={color.textBrand} center>{mode === 'login' ? 'New to Velora? Create an account' : 'Already have an account? Sign in'}</T>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}

function Field({ secure, ...p }: { placeholder: string; value: string; onChangeText: (t: string) => void; secure?: boolean; keyboardType?: 'email-address' }) {
  return (
    <TextInput
      {...p}
      secureTextEntry={secure}
      autoCapitalize="none"
      placeholderTextColor={color.textTertiary}
      style={{ height: 48, borderRadius: radius.lg, backgroundColor: color.subtle, paddingHorizontal: 16, fontFamily: font.regular, fontSize: 16, color: color.text }}
    />
  );
}
