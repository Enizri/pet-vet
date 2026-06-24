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
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 26 }}
          keyboardShouldPersistTaps="handled">
          <View style={{ alignItems: 'center', marginBottom: 34 }}>
            <Paw size={44} color={colors.gold} />
            <Text style={{ fontFamily: fonts.serif, fontSize: 34, color: colors.ink, marginTop: 14 }}>
              Preferred Paws
            </Text>
            <Text style={{ fontFamily: fonts.serifItalic, fontSize: 15, color: colors.muted, marginTop: 4 }}>
              Exceptional care. Exclusively yours.
            </Text>
          </View>

          <View style={{ gap: 14 }}>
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
              placeholder="••••••••"
            />

            {error ? (
              <Text style={{ fontFamily: fonts.sansMed, fontSize: 12.5, color: colors.danger }}>{error}</Text>
            ) : null}

            <Button label="Sign In" onPress={onSubmit} loading={loading} style={{ marginTop: 4 }} />
          </View>

          <Link href="/(auth)/signup" style={{ marginTop: 24, alignSelf: 'center' }}>
            <Text style={{ fontFamily: fonts.sans, fontSize: 13, color: colors.muted }}>
              New here? <Text style={{ fontFamily: fonts.sansBold, color: colors.ink }}>Create an account</Text>
            </Text>
          </Link>

          <Text
            style={{
              fontFamily: fonts.sans,
              fontSize: 11.5,
              color: colors.muted2,
              textAlign: 'center',
              marginTop: 28,
            }}>
            Demo account: demo@preferredpaws.app
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
