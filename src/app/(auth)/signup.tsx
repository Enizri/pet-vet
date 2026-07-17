import { Link } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { AuthScreenLayout } from '@/components/auth/AuthScreenLayout';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { useAuth } from '@/lib/auth';
import { colors, fonts } from '@/lib/theme';
import type { Role } from '@/lib/types';

const ROLE_LABELS = ['Pet owner', 'Veterinarian'] as const;
type RoleLabel = (typeof ROLE_LABELS)[number];

export default function Signup() {
  const { signUp } = useAuth();
  const [roleLabel, setRoleLabel] = useState<RoleLabel>('Pet owner');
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
    setLoading(true);
    const role: Role = roleLabel === 'Veterinarian' ? 'vet' : 'client';
    const { error } = await signUp(email, password, fullName, role);
    setLoading(false);
    if (error) {
      setError(error);
    } else {
      // With "Confirm email" disabled, a session is created and (auth)/_layout
      // redirects. Otherwise tell the user to confirm.
      setNotice('Account created! If you are not signed in automatically, confirm your email and log in.');
    }
  }

  return (
    <AuthScreenLayout
      title="Create your account"
      subtitle="We're here for every step."
      pawSize={40}
      titleSize={30}
      subtitleSize={14.5}
      headerMarginBottom={30}
    >
      <View style={{ gap: 14 }}>
        <View style={{ gap: 7 }}>
          <Text style={{ fontFamily: fonts.sansMed, fontSize: 11.5, color: colors.muted, letterSpacing: 0.3 }}>
            I am a
          </Text>
          <SegmentedControl
            segments={ROLE_LABELS as unknown as string[]}
            value={roleLabel}
            onChange={(s) => setRoleLabel(s as RoleLabel)}
          />
        </View>
        <Field
          label="Full name"
          value={fullName}
          onChangeText={setFullName}
          placeholder={roleLabel === 'Veterinarian' ? 'Dr. Sophia Harper' : 'Alex Morgan'}
        />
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

        <Button label="Create Account" onPress={onSubmit} loading={loading} style={{ marginTop: 4 }} />
      </View>

      <Link href="/(auth)/login" style={{ marginTop: 24, alignSelf: 'center' }}>
        <Text style={{ fontFamily: fonts.sans, fontSize: 13, color: colors.muted }}>
          Already have an account? <Text style={{ fontFamily: fonts.sansBold, color: colors.ink }}>Sign in</Text>
        </Text>
      </Link>
    </AuthScreenLayout>
  );
}
