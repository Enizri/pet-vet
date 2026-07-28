import { useState } from 'react';
import { Alert, Pressable, Text } from 'react-native';
import { careFileName, openCareFile } from '@/lib/careFiles';
import { errorMessage } from '@/lib/errors';
import { FileText } from '@/lib/icons';
import { t } from '@/lib/i18n';
import { fonts, radius, useTheme } from '@/lib/theme';

// A file hanging off a care record — the vet's lab result or discharge PDF, on
// the vet's client screen and on the owner's own timeline alike. care-files is
// a private bucket, so the URL is minted on press and lives 60 seconds: nothing
// to keep fresh, and nothing to leak out of the screen it was made in.
export function AttachmentRow({ path }: { path: string }) {
  const { colors } = useTheme();
  const [opening, setOpening] = useState(false);

  async function open() {
    setOpening(true);
    try {
      await openCareFile(path);
    } catch (e) {
      Alert.alert(t('vet.openFileFailTitle'), errorMessage(e));
    } finally {
      setOpening(false);
    }
  }

  return (
    <Pressable
      onPress={open}
      disabled={opening}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 7,
        marginTop: 6,
        paddingVertical: 6,
        paddingHorizontal: 9,
        borderRadius: radius.sm,
        borderWidth: 1,
        borderColor: colors.border,
        opacity: opening ? 0.5 : 1,
      }}
    >
      <FileText size={13} color={colors.goldDeep} strokeWidth={1.7} />
      <Text style={{ fontFamily: fonts.sans, fontSize: 11, color: colors.ink, flex: 1 }} numberOfLines={1}>
        {careFileName(path)}
      </Text>
    </Pressable>
  );
}
