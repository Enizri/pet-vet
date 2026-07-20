import AsyncStorage from '@react-native-async-storage/async-storage';
import { Link } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import LottieView from 'lottie-react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { useAuth } from '@/lib/auth';
import { Check } from '@/lib/icons';
import { colors, fonts, sp } from '@/lib/theme';

// Session always persists (see supabase.ts); "remember me" just prefills the
// email next visit.
const REMEMBER_KEY = 'login:rememberedEmail';

// Returning members: Superpower-style luminous white room. A pale sky wash
// at the top melts into warm white long before the content starts — no card,
// no sheet edge, just fog. The begging pup sits in the light.

const WHITE = '#FAF9F6';

export default function Login() {
  const { signIn } = useAuth();
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(REMEMBER_KEY).then((saved) => {
      if (saved) {
        setEmail(saved);
        setRemember(true);
      }
    });
  }, []);

  async function onSubmit() {
    setError(null);
    setLoading(true);
    const { error } = await signIn(email, password);
    setLoading(false);
    if (error) {
      setError(error);
      return;
    }
    if (remember) await AsyncStorage.setItem(REMEMBER_KEY, email.trim());
    else await AsyncStorage.removeItem(REMEMBER_KEY);
    // success → AuthProvider's onAuthStateChange redirects via (auth)/_layout
  }

  return (
    <View style={{ flex: 1, backgroundColor: WHITE }}>
      <StatusBar style="dark" />

      {/* Pale sky at the top, long gradual dissolve into white — the
          Superpower "fog" read: light everywhere, no hard seams. */}
      <LinearGradient
        colors={['#D9E7F0', '#E9F0F1', 'rgba(250,249,246,0)']}
        locations={[0, 0.55, 1]}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '70%' }}
      />

      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
            {/* Centerpiece: the begging pup, fog dissolving beneath it. */}
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: sp(4) }}>
              <Animated.View entering={FadeInDown.duration(700)}>
                <LottieView
                  source={require('../../../assets/animations/dog-begging.json')}
                  autoPlay
                  loop
                  style={{ width: 280, height: 280, backgroundColor: 'transparent' }}
                />
              </Animated.View>
            </View>

            <Animated.View
              entering={FadeInDown.duration(500).delay(250)}
              style={{
                paddingHorizontal: 24,
                paddingBottom: insets.bottom + sp(4),
                gap: 14,
              }}
            >
              <Field
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
                autoComplete="email"
                placeholder="Email"
              />
              <Field value={password} onChangeText={setPassword} secureTextEntry placeholder="Password" />

              <Pressable
                onPress={() => setRemember((r) => !r)}
                hitSlop={8}
                style={{ flexDirection: 'row', alignItems: 'center', gap: sp(2), alignSelf: 'flex-start' }}
              >
                <View
                  style={{
                    width: 20,
                    height: 20,
                    borderRadius: 6,
                    borderWidth: 1.5,
                    borderColor: remember ? colors.forest : colors.muted2,
                    backgroundColor: remember ? colors.forest : 'transparent',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {remember ? <Check size={13} color="#FFF" strokeWidth={3} /> : null}
                </View>
                <Text style={{ fontFamily: fonts.sansMed, fontSize: 13, color: colors.muted }}>Remember me</Text>
              </Pressable>

              {error ? (
                <Text style={{ fontFamily: fonts.sansMed, fontSize: 12.5, color: '#B4543C' }}>{error}</Text>
              ) : null}

              <Button label="Sign In" onPress={onSubmit} loading={loading} style={{ marginTop: 4 }} />

              <Link href="/(auth)/welcome" style={{ marginTop: sp(2), alignSelf: 'center' }}>
                <Text style={{ fontFamily: fonts.sans, fontSize: 13, color: colors.muted }}>
                  New here? <Text style={{ fontFamily: fonts.sansBold, color: colors.forest }}>Create an account</Text>
                </Text>
              </Link>

              <Text
                style={{
                  fontFamily: fonts.sans,
                  fontSize: 11.5,
                  color: colors.muted2,
                  textAlign: 'center',
                }}
              >
                Demo account: demo@preferredpaws.app
              </Text>
            </Animated.View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}
