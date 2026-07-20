import { Link } from 'expo-router';
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { AuthScreenLayout } from '@/components/auth/AuthScreenLayout';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { useAuth } from '@/lib/auth';
import { t } from '@/lib/i18n';
import { clearPendingInvite, getPendingInvite, setPendingInvite } from '@/lib/invite';
import { Heart } from '@/lib/icons';
import { colors, fonts, radius, sp } from '@/lib/theme';

// Client signup. Vets have their own front door — see vet.tsx.
export default function Signup() {
  const { signUp } = useAuth();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  // Clients MAY enter a vet code (usually it arrives via an invite link/QR —
  // see useInviteCapture — and we prefill it here).
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  // Clients rarely have a code, so it hides behind a disclosure — but a code
  // captured from an invite link must never be invisible.
  const [showCode, setShowCode] = useState(false);

  useEffect(() => {
    getPendingInvite().then((p) => {
      if (p?.code) {
        setCode(p.code);
        setShowCode(true);
      }
    });
  }, []);

  async function onSubmit() {
    setError(null);
    setNotice(null);
    if (password.length < 6) {
      setError(t('auth.passwordMinLength'));
      return;
    }
    const trimmedCode = code.trim();
    if (trimmedCode && !/^\d{6}$/.test(trimmedCode)) {
      setError(t('auth.vetCodeSixDigits'));
      return;
    }

    // Stash the pending onboarding BEFORE signUp: with "Confirm email" off the
    // session arrives immediately and index.tsx redeems it, possibly before this
    // function returns. Clients with no code onboard organically — clear any code
    // captured from an earlier link so it doesn't bind them by surprise.
    if (trimmedCode) {
      await setPendingInvite({ intent: 'client', code: trimmedCode });
    } else {
      await clearPendingInvite();
    }

    setLoading(true);
    const { error } = await signUp(email, password, fullName);
    setLoading(false);
    if (error) {
      await clearPendingInvite();
      setError(error);
    } else {
      // With "Confirm email" off, a session is created and (auth)/_layout bounces
      // to index, which redeems the code. Otherwise tell them to confirm first.
      setNotice(t('auth.accountCreatedConfirm'));
    }
  }

  return (
    <AuthScreenLayout
      title={t('auth.createYourAccount')}
      subtitle={t('auth.signupSubtitle')}
      pawSize={40}
      titleSize={30}
      subtitleSize={14.5}
      headerMarginBottom={30}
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
          <Heart size={15} color={colors.goldDeep} />
          <Text style={{ fontFamily: fonts.sansBold, fontSize: 13, color: colors.ink }}>{t('auth.yourDetails')}</Text>
        </View>
        <Text style={{ fontFamily: fonts.sans, fontSize: 12, color: colors.muted, marginTop: -sp(2) }}>
          {t('auth.signupBlurb')}
        </Text>
        <Field
          label={t('auth.fullNameLabel')}
          value={fullName}
          onChangeText={setFullName}
          placeholder={t('auth.fullNamePlaceholder')}
        />
        <Field
          label={t('auth.emailLabel')}
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
          autoComplete="email"
          placeholder={t('auth.emailExamplePlaceholder')}
        />
        <Field
          label={t('auth.passwordLabel')}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          placeholder={t('auth.passwordPlaceholder')}
        />

        {showCode ? (
          <Field
            label={t('auth.vetCodeOptionalLabel')}
            value={code}
            onChangeText={setCode}
            keyboardType="number-pad"
            maxLength={6}
            placeholder={t('auth.codePlaceholder')}
          />
        ) : (
          <Text
            onPress={() => setShowCode(true)}
            style={{ fontFamily: fonts.sansBold, fontSize: 12.5, color: colors.goldDeep, alignSelf: 'flex-start' }}
          >
            {t('auth.haveVetCode')}
          </Text>
        )}

        {error ? (
          <Text style={{ fontFamily: fonts.sansMed, fontSize: 12.5, color: colors.danger }}>{error}</Text>
        ) : null}
        {notice ? (
          <Text style={{ fontFamily: fonts.sansMed, fontSize: 12.5, color: colors.pillDoneFg }}>{notice}</Text>
        ) : null}

        <Button label={t('auth.createAccount')} onPress={onSubmit} loading={loading} style={{ marginTop: 4 }} />
      </Animated.View>

      <Link href="/(auth)/login" style={{ marginTop: 24, alignSelf: 'center' }}>
        <Text style={{ fontFamily: fonts.sans, fontSize: 13, color: colors.muted }}>
          {t('auth.alreadyHaveAccount')}{' '}
          <Text style={{ fontFamily: fonts.sansBold, color: colors.ink }}>{t('welcome.signIn')}</Text>
        </Text>
      </Link>
    </AuthScreenLayout>
  );
}
