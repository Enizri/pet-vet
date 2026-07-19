import { Link } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { useAuth } from '@/lib/auth';
import { clearPendingInvite, setPendingInvite } from '@/lib/invite';
import { KeyRound, Stethoscope } from '@/lib/icons';
import { colors, fonts, radius, sp } from '@/lib/theme';

// The vet front door: dark forest register (matching welcome), clinic-code
// first. Vets are provisioned by the team — the 6-digit code is the invitation.
// Nothing here grants a role; index.tsx redeems the code via claimVet.
export default function VetEntry() {
  const { signUp } = useAuth();

  const [code, setCode] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit() {
    setError(null);
    setNotice(null);
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    const trimmedCode = code.trim();
    if (!/^\d{6}$/.test(trimmedCode)) {
      setError('Enter the 6-digit clinic code from our team.');
      return;
    }

    // Stash the pending onboarding BEFORE signUp: with "Confirm email" off the
    // session arrives immediately and index.tsx redeems it, possibly before this
    // function returns.
    await setPendingInvite({ intent: 'vet', code: trimmedCode });

    setLoading(true);
    const { error } = await signUp(email, password, fullName);
    setLoading(false);
    if (error) {
      await clearPendingInvite();
      setError(error);
    } else {
      // With "Confirm email" off, a session is created and (auth)/_layout bounces
      // to index, which redeems the code. Otherwise tell them to confirm first.
      setNotice('Account created! If you are not signed in automatically, confirm your email and log in.');
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.forest }}>
      <StatusBar style="light" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 26 }}
          keyboardShouldPersistTaps="handled"
        >
          <View style={{ alignItems: 'center', marginBottom: sp(7) }}>
            <Stethoscope size={36} color={colors.gold} />
            <Text style={{ fontFamily: fonts.serif, fontSize: 32, color: colors.cream, marginTop: 13 }}>
              Join the clinic
            </Text>
            <Text style={{ fontFamily: fonts.serifItalic, fontSize: 15, color: colors.gold, marginTop: 4 }}>
              Your invitation awaits.
            </Text>
            <View
              style={{
                height: 1,
                alignSelf: 'stretch',
                backgroundColor: colors.gold,
                opacity: 0.5,
                marginTop: sp(6),
                marginHorizontal: sp(10),
              }}
            />
          </View>

          <Animated.View
            entering={FadeInDown.duration(450).delay(100)}
            style={{
              backgroundColor: colors.card,
              borderRadius: radius.xl,
              borderTopWidth: 2,
              borderTopColor: colors.gold,
              padding: sp(5),
              gap: 14,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: sp(2) }}>
              <KeyRound size={15} color={colors.goldDeep} />
              <Text style={{ fontFamily: fonts.sansBold, fontSize: 13, color: colors.ink }}>Clinic access</Text>
            </View>
            <Text style={{ fontFamily: fonts.sans, fontSize: 12, color: colors.muted, marginTop: -sp(2) }}>
              Enter the 6-digit code our team sent you. It links your account to the clinic.
            </Text>
            <Field
              label="Clinic code"
              value={code}
              onChangeText={setCode}
              keyboardType="number-pad"
              maxLength={6}
              placeholder="123456"
            />
            <Field label="Full name" value={fullName} onChangeText={setFullName} placeholder="Alex Morgan" />
            <Field
              label="Email"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              autoComplete="email"
              placeholder="you@example.com"
            />
            <Field
              label="Password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              placeholder="At least 6 characters"
            />

            {error ? (
              <Text style={{ fontFamily: fonts.sansMed, fontSize: 12.5, color: colors.danger }}>{error}</Text>
            ) : null}
            {notice ? (
              <Text style={{ fontFamily: fonts.sansMed, fontSize: 12.5, color: colors.pillDoneFg }}>{notice}</Text>
            ) : null}

            <Button label="Join the Clinic" onPress={onSubmit} loading={loading} style={{ marginTop: 4 }} />
          </Animated.View>

          <Link href="/(auth)/login" style={{ marginTop: 24, alignSelf: 'center' }}>
            <Text style={{ fontFamily: fonts.sans, fontSize: 13, color: 'rgba(241,236,222,0.85)' }}>
              Already have an account? <Text style={{ fontFamily: fonts.sansBold, color: colors.cream }}>Sign in</Text>
            </Text>
          </Link>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
