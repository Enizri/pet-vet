import { LinearGradient } from 'expo-linear-gradient';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useVideoPlayer, VideoView } from 'expo-video';
import { ReactNode } from 'react';
import { Platform, StyleSheet, Text, useWindowDimensions, View, ViewStyle } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeInUp } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AnimatedHeadline } from '@/components/auth/AnimatedHeadline';
import { RoleCard } from '@/components/auth/RoleCard';
import { Paw, Stethoscope } from '@/lib/icons';
import { colors, fonts, sp } from '@/lib/theme';

// The pre-login front door. One screen, two audiences: the cards swap the
// route params, not the role.
//
// Deliberately NOT a role picker — the two paths aren't symmetric. Owners
// self-serve; vets are provisioned by the team (0002_roles.sql), so their branch
// only offers sign-in. Nothing chosen here is trusted: the card picks copy,
// never a role. Role comes from the profiles row after sign-in.

// Liquid glass on iOS 26+, dark-frosted panel everywhere else.
function GlassSheet({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  const base: ViewStyle = {
    borderRadius: 28,
    padding: sp(5),
    overflow: 'hidden',
    ...style,
  };
  if (Platform.OS === 'ios' && isLiquidGlassAvailable()) {
    return (
      <GlassView glassEffectStyle="regular" style={base}>
        {children}
      </GlassView>
    );
  }
  return (
    <View
      style={{
        ...base,
        backgroundColor: 'rgba(245,239,227,0.14)',
        borderWidth: 1,
        borderColor: 'rgba(241,236,222,0.18)',
      }}
    >
      {children}
    </View>
  );
}

// Slow-motion dogs on a meadow (Pexels, free license), 540p/28s — bundled so
// the front door never waits on the network.
const WELCOME_VIDEO = require('@/assets/videos/welcome-loop.mp4');

export default function Welcome() {
  const router = useRouter();
  const { height } = useWindowDimensions();
  const compact = height < 700;

  const player = useVideoPlayer(WELCOME_VIDEO, (p) => {
    p.loop = true;
    p.muted = true;
    p.play();
  });

  return (
    <View style={{ flex: 1, backgroundColor: '#1C241A' }}>
      <StatusBar style="light" />

      {/* Paint order: gradient poster → video fades over it → brand scrim on top. */}
      <LinearGradient
        colors={['#3A4A34', '#2F3A2A', '#1C241A']}
        locations={[0, 0.45, 1]}
        style={StyleSheet.absoluteFill}
      />
      <Animated.View entering={FadeIn.duration(800)} style={StyleSheet.absoluteFill}>
        <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="cover" nativeControls={false} />
      </Animated.View>
      <LinearGradient
        colors={['rgba(28,36,26,0.55)', 'rgba(28,36,26,0.35)', 'rgba(28,36,26,0.92)']}
        locations={[0, 0.4, 1]}
        style={StyleSheet.absoluteFill}
      />

      <SafeAreaView style={{ flex: 1 }}>
        <View style={{ flex: 1, padding: 26, justifyContent: 'space-between' }}>
          <View>
            <Animated.View entering={FadeInDown.duration(600)}>
              <Paw size={34} color={colors.gold} />
              <Text
                style={{
                  fontFamily: fonts.sansBold,
                  fontSize: 11,
                  letterSpacing: 3,
                  color: colors.sand,
                  marginTop: sp(3),
                }}
              >
                PREFERRED PAWS
              </Text>
            </Animated.View>

            <View style={{ marginTop: sp(6) }}>
              <AnimatedHeadline
                baseDelay={250}
                fontSize={compact ? 36 : 42}
                lineHeight={compact ? 42 : 48}
                text={'Exceptional care.\nExclusively yours.'}
              />
            </View>
            <Animated.Text
              entering={FadeInDown.duration(500).delay(900)}
              style={{
                fontFamily: fonts.serifItalic,
                fontSize: 16,
                color: 'rgba(241,236,222,0.75)',
                marginTop: sp(3),
              }}
            >
              Concierge veterinary care, delivered to you.
            </Animated.Text>
          </View>

          <Animated.View entering={FadeInUp.duration(600).delay(500)}>
            <GlassSheet>
              <Text
                style={{
                  fontFamily: fonts.sansMed,
                  fontSize: 12,
                  letterSpacing: 2,
                  color: 'rgba(241,236,222,0.7)',
                  marginBottom: sp(3),
                }}
              >
                CONTINUE AS
              </Text>
              <View style={{ gap: 10 }}>
                <RoleCard
                  icon={<Paw size={20} color={colors.goldDeep} />}
                  title="Pet Owner"
                  subtitle="Book care and manage your pets"
                  onPress={() => router.push({ pathname: '/(auth)/signup', params: { intent: 'client' } })}
                />
                <RoleCard
                  icon={<Stethoscope size={19} color={colors.goldDeep} />}
                  title="Veterinarian"
                  subtitle="Your patients and schedule, with you"
                  onPress={() => router.push({ pathname: '/(auth)/signup', params: { intent: 'vet' } })}
                />
              </View>
              <Text
                onPress={() => router.push('/(auth)/login')}
                style={{
                  fontFamily: fonts.sans,
                  fontSize: 13,
                  color: 'rgba(241,236,222,0.7)',
                  textAlign: 'center',
                  marginTop: sp(4),
                }}
              >
                Already with us? <Text style={{ fontFamily: fonts.sansBold, color: colors.cream }}>Sign in</Text>
              </Text>
            </GlassSheet>
          </Animated.View>
        </View>
      </SafeAreaView>
    </View>
  );
}
