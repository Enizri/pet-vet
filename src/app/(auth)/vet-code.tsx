import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { AuthScreenLayout } from '@/components/auth/AuthScreenLayout';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { getVetByCode } from '@/lib/api';
import { errorMessage } from '@/lib/errors';
import { colors, fonts } from '@/lib/theme';
import { useVetSelection } from '@/lib/vetSelection';

export default function VetCode() {
  const router = useRouter();
  const { completeVetGate, vetGateComplete } = useVetSelection();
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
      const vet = await getVetByCode(trimmed);
      if (!vet) {
        setError("That code doesn't match a vet. Double-check and try again.");
        return;
      }
      await completeVetGate(vet.id);
      router.replace('/(auth)/login');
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

        {vetGateComplete && router.canGoBack() ? (
          <Button label="Cancel" variant="secondary" onPress={() => router.back()} />
        ) : null}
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
