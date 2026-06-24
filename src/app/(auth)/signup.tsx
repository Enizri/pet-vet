import { Link } from 'expo-router';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../../components/Button';
import { Field } from '../../components/Field';
import { useAuth } from '../../lib/auth';
import { Paw } from '../../lib/icons';
import { colors, fonts } from '../../lib/theme';

export default function Signup() {
  const { signUp } = useAuth();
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
    const { error } = await signUp(email, password, fullName);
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
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 26 }}
          keyboardShouldPersistTaps="handled">
          <View style={{ alignItems: 'center', marginBottom: 30 }}>
            <Paw size={40} color={colors.gold} />
            <Text style={{ fontFamily: fonts.serif, fontSize: 30, color: colors.ink, marginTop: 12 }}>
              Create your account
            </Text>
            <Text style={{ fontFamily: fonts.serifItalic, fontSize: 14.5, color: colors.muted, marginTop: 4 }}>
              We're here for every step.
            </Text>
          </View>

          <View style={{ gap: 14 }}>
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

            <Button label="Create Account" onPress={onSubmit} loading={loading} style={{ marginTop: 4 }} />
          </View>

          <Link href="/(auth)/login" style={{ marginTop: 24, alignSelf: 'center' }}>
            <Text style={{ fontFamily: fonts.sans, fontSize: 13, color: colors.muted }}>
              Already have an account? <Text style={{ fontFamily: fonts.sansBold, color: colors.ink }}>Sign in</Text>
            </Text>
          </Link>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
