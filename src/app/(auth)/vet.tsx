import { Link } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { AuthScreenLayout } from '@/components/auth/AuthScreenLayout';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { useAuth } from '@/lib/auth';
import { clearPendingInvite, setPendingInvite } from '@/lib/invite';
import { KeyRound } from '@/lib/icons';
import { colors, fonts, radius, sp } from '@/lib/theme';

// The vet front door: same warm light-room wash as the pet-owner signup,
// clinic-code first. Vets are provisioned by the team — the 6-digit code is the
// invitation. Nothing here grants a role; index.tsx redeems the code via claimVet.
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
    <AuthScreenLayout
      title="Join the clinic"
      subtitle="Your invitation awaits."
      titleSize={32}
      subtitleSize={15}
      headerMarginBottom={sp(7)}
      headerDivider
    >
      <Animated.View
        entering={FadeInDown.duration(450).delay(100)}
        style={{
          backgroundColor: colors.card,
          borderRadius: radius.xl,
          borderWidth: 1,
          borderColor: colors.borderSoft,
          borderTopWidth: 2,
          borderTopColor: colors.gold,
          padding: sp(5),
          gap: 14,
          shadowColor: colors.forest,
          shadowOpacity: 0.1,
          shadowRadius: 18,
          shadowOffset: { width: 0, height: 10 },
          elevation: 4,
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
        <Text style={{ fontFamily: fonts.sans, fontSize: 13, color: colors.muted }}>
          Already have an account? <Text style={{ fontFamily: fonts.sansBold, color: colors.ink }}>Sign in</Text>
        </Text>
      </Link>
    </AuthScreenLayout>
  );
}
