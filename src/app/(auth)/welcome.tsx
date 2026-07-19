import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '@/components/ui/Button';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Paw } from '@/lib/icons';
import { colors, fonts, radius } from '@/lib/theme';

// The pre-login front door. One screen, two audiences: the segment swaps the
// copy and the CTA stack, not the route.
//
// Deliberately NOT a role picker — the two paths aren't symmetric. Owners
// self-serve; vets are provisioned by the team (0002_roles.sql), so their branch
// only offers sign-in. Nothing chosen here is trusted: the segment picks copy,
// never a role. Role comes from the profiles row after sign-in.
const OWNER = 'Pet Owner';
const VET = 'Veterinary';

export default function Welcome() {
  const router = useRouter();
  const [segment, setSegment] = useState(OWNER);
  const isVet = segment === VET;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <SafeAreaView style={{ flex: 1 }}>
        <View style={{ flex: 1, padding: 26, justifyContent: 'space-between' }}>
          <SegmentedControl segments={[OWNER, VET]} value={segment} onChange={setSegment} />

          <View style={{ alignItems: 'center' }}>
            <Image
              source={require('@/assets/images/placeholder-dog.jpg')}
              style={{
                width: '100%',
                aspectRatio: 1.1,
                borderRadius: radius.xxl,
                backgroundColor: colors.cardAlt,
              }}
              contentFit="cover"
              transition={220}
            />

            <View style={{ marginTop: 26 }}>
              <Paw size={38} color={colors.gold} />
            </View>
            <Text
              style={{
                fontFamily: fonts.serif,
                fontSize: 31,
                lineHeight: 37,
                color: colors.ink,
                textAlign: 'center',
                marginTop: 12,
              }}
            >
              {isVet ? 'Your clinic,\nin your pocket.' : 'Exceptional care.\nExclusively yours.'}
            </Text>
            <Text
              style={{
                fontFamily: fonts.serifItalic,
                fontSize: 15,
                color: colors.muted,
                textAlign: 'center',
                marginTop: 6,
              }}
            >
              {isVet ? 'Your patients and schedule, always with you.' : 'Concierge veterinary care, delivered to you.'}
            </Text>
          </View>

          <View style={{ gap: 11 }}>
            {isVet ? (
              <>
                <Button
                  label="Create Account"
                  onPress={() => router.push({ pathname: '/(auth)/signup', params: { intent: 'vet' } })}
                />
                <Button label="Sign In" variant="secondary" onPress={() => router.push('/(auth)/login')} />
                <Text
                  style={{
                    fontFamily: fonts.sans,
                    fontSize: 11.5,
                    color: colors.muted2,
                    textAlign: 'center',
                    marginTop: 3,
                  }}
                >
                  Have the clinic code from our team? Create your account to get set up.
                </Text>
              </>
            ) : (
              <>
                <Button
                  label="Create Account"
                  onPress={() => router.push({ pathname: '/(auth)/signup', params: { intent: 'client' } })}
                />
                <Button label="Sign In" variant="secondary" onPress={() => router.push('/(auth)/login')} />
              </>
            )}
          </View>
        </View>
      </SafeAreaView>
    </View>
  );
}
