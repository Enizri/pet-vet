import { Link } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { StyleSheet, Text, View , KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { useAuth } from '@/lib/auth';
import { Paw } from '@/lib/icons';
import { colors, fonts, radius, sp } from '@/lib/theme';

// Returning members get a hushed, luminous room: deep forest wash with soft
// gold and olive auras (Lovi/mymind-style), a glass sheet, two fields.
// Deliberately unlike signup (cream card), vet (flat forest), welcome (video).

// Aura backdrop: two large soft radial glows over the forest base. SVG blobs
// with radial alpha falloff read as blurred light without any blur dependency.
function AuraBackdrop() {
  return (
    <Svg style={StyleSheet.absoluteFill} viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice">
      <Defs>
        <RadialGradient id="gold" cx="50%" cy="50%" r="50%">
          <Stop offset="0%" stopColor={colors.gold} stopOpacity={0.55} />
          <Stop offset="55%" stopColor={colors.gold} stopOpacity={0.18} />
          <Stop offset="100%" stopColor={colors.gold} stopOpacity={0} />
        </RadialGradient>
        <RadialGradient id="olive" cx="50%" cy="50%" r="50%">
          <Stop offset="0%" stopColor="#5A6B4A" stopOpacity={0.6} />
          <Stop offset="60%" stopColor="#5A6B4A" stopOpacity={0.2} />
          <Stop offset="100%" stopColor="#5A6B4A" stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Ellipse cx="78" cy="18" rx="55" ry="42" fill="url(#gold)" />
      <Ellipse cx="15" cy="72" rx="60" ry="48" fill="url(#olive)" />
    </Svg>
  );
}

const glassField = {
  backgroundColor: 'rgba(241,236,222,0.14)',
  borderColor: 'rgba(241,236,222,0.28)',
  color: colors.cream,
} as const;

export default function Login() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit() {
    setError(null);
    setLoading(true);
    const { error } = await signIn(email, password);
    setLoading(false);
    if (error) setError(error);
    // success → AuthProvider's onAuthStateChange redirects via (auth)/_layout
  }

  return (
    <View style={{ flex: 1, backgroundColor: '#1C241A' }}>
      <StatusBar style="light" />

      {/* Paint order: forest wash → auras → gentle bottom vignette so the
          glass sheet sits on the darkest ground. */}
      <LinearGradient
        colors={['#2A3625', '#232E1F', '#161D13']}
        locations={[0, 0.5, 1]}
        style={StyleSheet.absoluteFill}
      />
      <AuraBackdrop />
      <LinearGradient
        colors={['rgba(22,29,19,0)', 'rgba(22,29,19,0.35)', 'rgba(22,29,19,0.75)']}
        locations={[0, 0.55, 1]}
        style={StyleSheet.absoluteFill}
      />

      <SafeAreaView style={{ flex: 1 }}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView
            contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 24, paddingBottom: sp(4) }}
            keyboardShouldPersistTaps="handled"
          >
            {/* Crest centerpiece: paw in a double gold ring, letterspaced caps,
                serif wordmark, diamond hairline — membership-club register. */}
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: sp(8) }}>
              <Animated.View entering={FadeInDown.duration(700)} style={{ alignItems: 'center' }}>
                <View
                  style={{
                    width: 92,
                    height: 92,
                    borderRadius: 46,
                    borderWidth: 1,
                    borderColor: 'rgba(169,143,95,0.45)',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <View
                    style={{
                      width: 74,
                      height: 74,
                      borderRadius: 37,
                      borderWidth: 1,
                      borderColor: colors.gold,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: 'rgba(169,143,95,0.1)',
                    }}
                  >
                    <Paw size={32} color={colors.gold} />
                  </View>
                </View>

                <Text
                  style={{
                    fontFamily: fonts.sansBold,
                    fontSize: 11,
                    letterSpacing: 4,
                    color: colors.gold,
                    marginTop: sp(6),
                  }}
                >
                  WELCOME BACK TO
                </Text>
                <Text
                  style={{
                    fontFamily: fonts.serif,
                    fontSize: 38,
                    color: colors.cream,
                    marginTop: sp(2),
                    textShadowColor: 'rgba(22,29,19,0.5)',
                    textShadowRadius: 14,
                    textShadowOffset: { width: 0, height: 2 },
                  }}
                >
                  Preferred Paws
                </Text>

                {/* hairline — diamond — hairline */}
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: sp(2), marginTop: sp(4) }}>
                  <View style={{ width: 44, height: 1, backgroundColor: colors.gold, opacity: 0.5 }} />
                  <View
                    style={{
                      width: 5,
                      height: 5,
                      backgroundColor: colors.gold,
                      transform: [{ rotate: '45deg' }],
                    }}
                  />
                  <View style={{ width: 44, height: 1, backgroundColor: colors.gold, opacity: 0.5 }} />
                </View>

                <Text
                  style={{
                    fontFamily: fonts.serifItalic,
                    fontSize: 15,
                    color: 'rgba(241,236,222,0.9)',
                    marginTop: sp(4),
                  }}
                >
                  Exceptional care. Exclusively yours.
                </Text>
              </Animated.View>
            </View>

            {/* Glass sheet, bottom-anchored like welcome's pill stack. */}
            <Animated.View
              entering={FadeInDown.duration(500).delay(250)}
              style={{
                backgroundColor: 'rgba(28,36,26,0.55)',
                borderWidth: 1,
                borderColor: 'rgba(241,236,222,0.18)',
                borderRadius: radius.xxl,
                padding: sp(5),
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
                placeholderTextColor="rgba(241,236,222,0.55)"
                style={glassField}
              />
              <Field
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                placeholder="Password"
                placeholderTextColor="rgba(241,236,222,0.55)"
                style={glassField}
              />

              {error ? (
                <Text style={{ fontFamily: fonts.sansMed, fontSize: 12.5, color: '#E2A491' }}>{error}</Text>
              ) : null}

              {/* Cream pill reads as the single point of light on the dark sheet. */}
              <Button
                label="Sign In"
                onPress={onSubmit}
                loading={loading}
                variant="secondary"
                style={{ marginTop: 4 }}
              />
            </Animated.View>

            <Link href="/(auth)/signup" style={{ marginTop: sp(5), alignSelf: 'center' }}>
              <Text style={{ fontFamily: fonts.sans, fontSize: 13, color: 'rgba(241,236,222,0.85)' }}>
                New here? <Text style={{ fontFamily: fonts.sansBold, color: colors.cream }}>Create an account</Text>
              </Text>
            </Link>

            <Text
              style={{
                fontFamily: fonts.sans,
                fontSize: 11.5,
                color: 'rgba(241,236,222,0.5)',
                textAlign: 'center',
                marginTop: sp(4),
              }}
            >
              Demo account: demo@preferredpaws.app
            </Text>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}
