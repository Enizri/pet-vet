import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useVideoPlayer, VideoView } from 'expo-video';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeInUp } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { RoleCard } from '@/components/auth/RoleCard';
import { Paw, Stethoscope } from '@/lib/icons';
import { colors, fonts, sp } from '@/lib/theme';

// The pre-login front door. One screen, two audiences: the pills swap the
// route params, not the role.
//
// Deliberately NOT a role picker — the two paths aren't symmetric. Owners
// self-serve; vets are provisioned by the team (0002_roles.sql), so their branch
// only offers sign-in. Nothing chosen here is trusted: the pill picks copy,
// never a role. Role comes from the profiles row after sign-in.

// Slow-motion dogs on a meadow (Pexels, free license), 540p/28s — bundled so
// the front door never waits on the network.
const WELCOME_VIDEO = require('@/assets/videos/welcome-loop.mp4');

export default function Welcome() {
  const router = useRouter();

  const player = useVideoPlayer(WELCOME_VIDEO, (p) => {
    p.loop = true;
    p.muted = true;
    p.play();
  });

  return (
    <View style={{ flex: 1, backgroundColor: '#1C241A' }}>
      <StatusBar style="light" />

      {/* Paint order: gradient poster → video fades over it → light vignette.
          Granola-style: the footage stays bright; just enough tint at the ends
          for the wordmark and the sign-in line. */}
      <LinearGradient
        colors={['#3A4A34', '#2F3A2A', '#1C241A']}
        locations={[0, 0.45, 1]}
        style={StyleSheet.absoluteFill}
      />
      <Animated.View entering={FadeIn.duration(800)} style={StyleSheet.absoluteFill}>
        <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="cover" nativeControls={false} />
      </Animated.View>
      <LinearGradient
        colors={['rgba(28,36,26,0.45)', 'rgba(28,36,26,0.15)', 'rgba(28,36,26,0.7)']}
        locations={[0, 0.5, 1]}
        style={StyleSheet.absoluteFill}
      />

      <SafeAreaView style={{ flex: 1 }}>
        <View style={{ flex: 1, paddingHorizontal: 24, paddingBottom: sp(3) }}>
          {/* Centered wordmark over the footage — the image is the message. */}
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
            <Animated.View entering={FadeInDown.duration(700)} style={{ alignItems: 'center', gap: sp(3) }}>
              <Paw size={44} color={colors.cream} />
              <Text
                style={{
                  fontFamily: fonts.serif,
                  fontSize: 38,
                  color: colors.cream,
                  textShadowColor: 'rgba(28,36,26,0.45)',
                  textShadowRadius: 14,
                  textShadowOffset: { width: 0, height: 2 },
                }}
              >
                Preferred Paws
              </Text>
              <Text
                style={{
                  fontFamily: fonts.serifItalic,
                  fontSize: 16,
                  color: 'rgba(241,236,222,0.9)',
                  textShadowColor: 'rgba(28,36,26,0.45)',
                  textShadowRadius: 10,
                  textShadowOffset: { width: 0, height: 1 },
                  marginTop: -sp(1),
                }}
              >
                Concierge veterinary care
              </Text>
            </Animated.View>
          </View>

          {/* Granola-style bottom stack: solid pills, one per audience. */}
          <View style={{ gap: sp(3) }}>
            <Animated.View entering={FadeInUp.duration(500).delay(300)}>
              <RoleCard
                icon={<Paw size={18} color={colors.goldDeep} />}
                label="Continue as Pet Owner"
                onPress={() => router.push({ pathname: '/(auth)/signup', params: { intent: 'client' } })}
              />
            </Animated.View>
            <Animated.View entering={FadeInUp.duration(500).delay(420)}>
              <RoleCard
                icon={<Stethoscope size={18} color={colors.goldDeep} />}
                label="Continue as Veterinarian"
                onPress={() => router.push({ pathname: '/(auth)/signup', params: { intent: 'vet' } })}
              />
            </Animated.View>

            <Animated.Text
              entering={FadeIn.duration(600).delay(600)}
              onPress={() => router.push('/(auth)/login')}
              style={{
                fontFamily: fonts.sans,
                fontSize: 13,
                color: 'rgba(241,236,222,0.85)',
                textAlign: 'center',
                paddingVertical: sp(2),
              }}
            >
              Already with us? <Text style={{ fontFamily: fonts.sansBold, color: colors.cream }}>Sign in</Text>
            </Animated.Text>
          </View>
        </View>
      </SafeAreaView>
    </View>
  );
}
