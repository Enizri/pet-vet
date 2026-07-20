import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useVideoPlayer, VideoView } from 'expo-video';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import LottieView from 'lottie-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { RoleCard } from '@/components/auth/RoleCard';
import { LanguageToggle } from '@/components/ui/LanguageToggle';
import { t } from '@/lib/i18n';
import { Paw, Stethoscope } from '@/lib/icons';
import { colors, fonts, sp } from '@/lib/theme';

// The pre-login front door. One screen, two audiences: owners go straight to
// signup; vets get their own clinic-code screen.
//
// Deliberately NOT a role picker — the two paths aren't symmetric. Owners
// self-serve; vets are provisioned by the team (0002_roles.sql). Nothing chosen
// here is trusted: the pill picks a screen, never a role. Role comes from the
// profiles row after sign-in.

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
        colors={['rgba(28,36,26,0.45)', 'rgba(28,36,26,0.15)', 'rgba(28,36,26,0.4)']}
        locations={[0, 0.5, 1]}
        style={StyleSheet.absoluteFill}
      />
      {/* Soft white fog rising from the bottom — the pills sit in light while
          the footage stays bright above. Matches the login screen. */}
      <LinearGradient
        colors={['rgba(250,249,246,0)', 'rgba(250,249,246,0.55)', 'rgba(250,249,246,0.92)']}
        locations={[0, 0.6, 1]}
        style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '72%' }}
      />

      <SafeAreaView style={{ flex: 1 }}>
        {/* Language switch — top-right, over the empty video sky. */}
        <View style={{ position: 'absolute', top: sp(2), right: 24, width: 128, zIndex: 10 }}>
          <LanguageToggle dark />
        </View>
        <View style={{ flex: 1, paddingHorizontal: 24, paddingBottom: sp(3) }}>
          {/* Centered wordmark over the footage — the image is the message. */}
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: sp(4) }}>
            <Animated.View entering={FadeInDown.duration(700)} style={{ alignItems: 'center', gap: sp(3) }}>
              <LottieView
                source={require('../../../assets/animations/paw-loader-white.json')}
                autoPlay
                loop={false}
                speed={0.5}
                style={{ width: 200, height: 200, marginBottom: -sp(6) }}
              />
              <Text
                style={{
                  fontFamily: fonts.serif,
                  fontSize: 38,
                  color: colors.forest,
                }}
              >
                petVet
              </Text>
              <Text
                style={{
                  fontFamily: fonts.serifItalic,
                  fontSize: 16,
                  color: colors.muted,
                  marginTop: -sp(1),
                }}
              >
                {t('welcome.tagline')}
              </Text>
            </Animated.View>
          </View>

          {/* Granola-style bottom stack: solid pills, one per audience. */}
          <View style={{ gap: sp(3) }}>
            <RoleCard
              icon={<Paw size={18} color={colors.goldDeep} />}
              label={t('welcome.signupOwner')}
              enterDelay={300}
              onPress={() => router.push('/(auth)/signup')}
            />
            <RoleCard
              icon={<Stethoscope size={18} color={colors.goldDeep} />}
              label={t('welcome.signupVet')}
              enterDelay={560}
              onPress={() => router.push('/(auth)/vet')}
            />

            <Animated.Text
              entering={FadeIn.duration(600).delay(1250)}
              onPress={() => router.push('/(auth)/login')}
              style={{
                fontFamily: fonts.sans,
                fontSize: 13,
                color: colors.muted,
                textAlign: 'center',
                paddingVertical: sp(2),
              }}
            >
              {t('welcome.alreadyPrefix')}
              <Text style={{ fontFamily: fonts.sansBold, color: colors.forest }}>{t('welcome.signIn')}</Text>
            </Animated.Text>
          </View>
        </View>
      </SafeAreaView>
    </View>
  );
}
