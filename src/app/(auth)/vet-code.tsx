import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { AuthScreenLayout } from '@/components/auth/AuthScreenLayout';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { bindVet } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { errorMessage } from '@/lib/errors';
import { colors, fonts } from '@/lib/theme';

// Shown once, post-login, to a client with no vet yet: they enter their vet's
// 6-digit code, which binds them server-side (profiles.selected_vet_id). That
// binding is the authorization boundary — see 0007_client_vet_binding.sql.
export default function VetCode() {
  const router = useRouter();
  const { refreshProfile } = useAuth();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit() {
    setError(null);
    const trimmed = code.trim();
    if (!/^\d{6}$/.test(trimmed)) {
      setError('Enter the 6-digit code your vet gave you.');
      return;
    }
    setLoading(true);
    try {
      await bindVet(trimmed);
      await refreshProfile();
      router.replace('/');
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthScreenLayout title="Preferred Paws" subtitle="Let's find your vet.">
      <View style={{ gap: 14 }}>
        <Field
          label="Vet code"
          value={code}
          onChangeText={setCode}
          keyboardType="number-pad"
          maxLength={6}
          placeholder="123456"
        />

        {error ? (
          <Text style={{ fontFamily: fonts.sansMed, fontSize: 12.5, color: colors.danger }}>{error}</Text>
        ) : null}

        <Button label="Continue" onPress={onSubmit} loading={loading} style={{ marginTop: 4 }} />
      </View>

      <Text
        style={{
          fontFamily: fonts.sans,
          fontSize: 11.5,
          color: colors.muted2,
          textAlign: 'center',
          marginTop: 28,
        }}
      >
        Ask your veterinarian&apos;s office for the 6-digit code.
      </Text>
    </AuthScreenLayout>
  );
}
