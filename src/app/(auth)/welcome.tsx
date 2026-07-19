import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useVideoPlayer, VideoView } from 'expo-video';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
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

      {/* Paint order: gradient poster → video fades over it → scrim on top.
          The scrim stays near-clear through the middle so the footage carries
          the screen, then falls to near-black where the content sits. */}
      <LinearGradient
        colors={['#3A4A34', '#2F3A2A', '#1C241A']}
        locations={[0, 0.45, 1]}
        style={StyleSheet.absoluteFill}
      />
      <Animated.View entering={FadeIn.duration(800)} style={StyleSheet.absoluteFill}>
        <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="cover" nativeControls={false} />
      </Animated.View>
      <LinearGradient
        colors={['rgba(28,36,26,0.5)', 'rgba(28,36,26,0.12)', 'rgba(28,36,26,0.55)', 'rgba(28,36,26,0.96)']}
        locations={[0, 0.3, 0.62, 1]}
        style={StyleSheet.absoluteFill}
      />

      <SafeAreaView style={{ flex: 1 }}>
        <View style={{ flex: 1, paddingHorizontal: 24, paddingVertical: sp(3) }}>
          {/* Brand mark, small and centered — the video owns the top half. */}
          <Animated.View
            entering={FadeInDown.duration(600)}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: sp(2),
            }}
          >
            <Paw size={20} color={colors.gold} />
            <Text
              style={{
                fontFamily: fonts.sansBold,
                fontSize: 11,
                letterSpacing: 3,
                color: colors.cream,
              }}
            >
              PREFERRED PAWS
            </Text>
          </Animated.View>

          <View style={{ flex: 1 }} />

          {/* Everything else lives in the darkened bottom third. */}
          <View style={{ gap: sp(5) }}>
            <View>
              <Animated.Text
                entering={FadeInDown.duration(500).delay(150)}
                style={{
                  fontFamily: fonts.sansBold,
                  fontSize: 11,
                  letterSpacing: 3,
                  color: colors.sand,
                  marginBottom: sp(2),
                }}
              >
                CONCIERGE VETERINARY CARE
              </Animated.Text>
              <AnimatedHeadline
                baseDelay={300}
                fontSize={compact ? 32 : 38}
                lineHeight={compact ? 38 : 44}
                text={'Exceptional care.\nExclusively yours.'}
              />
            </View>

            <Animated.View entering={FadeInUp.duration(600).delay(700)} style={{ flexDirection: 'row', gap: sp(3) }}>
              <RoleCard
                icon={<Paw size={21} color={colors.sand} />}
                title="Pet Owner"
                subtitle="Book care and manage your pets"
                onPress={() => router.push({ pathname: '/(auth)/signup', params: { intent: 'client' } })}
              />
              <RoleCard
                icon={<Stethoscope size={20} color={colors.sand} />}
                title="Veterinarian"
                subtitle="Your patients and schedule"
                onPress={() => router.push({ pathname: '/(auth)/signup', params: { intent: 'vet' } })}
              />
            </Animated.View>

            <Animated.Text
              entering={FadeIn.duration(600).delay(1000)}
              onPress={() => router.push('/(auth)/login')}
              style={{
                fontFamily: fonts.sans,
                fontSize: 13,
                color: 'rgba(241,236,222,0.7)',
                textAlign: 'center',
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
