import { Link } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { AuthScreenLayout } from '@/components/auth/AuthScreenLayout';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { useAuth } from '@/lib/auth';
import { colors, fonts } from '@/lib/theme';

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
    <AuthScreenLayout title="Preferred Paws" subtitle="Exceptional care. Exclusively yours.">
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
        <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry placeholder="••••••••" />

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

      <Link href="/(auth)/vet-code" style={{ marginTop: 14, alignSelf: 'center' }}>
        <Text style={{ fontFamily: fonts.sans, fontSize: 13, color: colors.muted }}>
          Not your vet? <Text style={{ fontFamily: fonts.sansBold, color: colors.ink }}>Change code</Text>
        </Text>
      </Link>

      <Text
        style={{
          fontFamily: fonts.sans,
          fontSize: 11.5,
          color: colors.muted2,
          textAlign: 'center',
          marginTop: 28,
        }}
      >
        Demo account: demo@preferredpaws.app
      </Text>
    </AuthScreenLayout>
  );
}
