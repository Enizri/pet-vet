import { type ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { GlassCard } from '@/components/ui/GlassCard';
import { IconChip } from '@/components/ui/IconChip';
import { t } from '@/lib/i18n';
import { CalendarPlus, FileText, Phone } from '@/lib/icons';
import { colors, fonts } from '@/lib/theme';

export function QuickActions({
  onBook,
  onCall,
  onRecords,
}: {
  onBook: () => void;
  onCall: () => void;
  onRecords: () => void;
}) {
  return (
    <View style={{ flexDirection: 'row', gap: 11, marginTop: 14 }}>
      <QuickAction label={t('home.quickBook')} onPress={onBook}>
        <CalendarPlus size={18} color={colors.gold} strokeWidth={1.6} />
      </QuickAction>
      <QuickAction label={t('home.quickCall')} onPress={onCall}>
        <Phone size={18} color={colors.gold} strokeWidth={1.6} />
      </QuickAction>
      <QuickAction label={t('home.quickRecords')} onPress={onRecords}>
        <FileText size={18} color={colors.gold} strokeWidth={1.6} />
      </QuickAction>
    </View>
  );
}

function QuickAction({ label, onPress, children }: { label: string; onPress: () => void; children: ReactNode }) {
  return (
    <Pressable onPress={onPress} style={{ flex: 1 }}>
      <GlassCard style={{ paddingVertical: 10, paddingHorizontal: 6, alignItems: 'center', gap: 7 }}>
        <IconChip size={36} rounded={11}>
          <>{children}</>
        </IconChip>
        <Text
          style={{
            fontFamily: fonts.sansMed,
            fontSize: 11,
            color: colors.ink,
            textAlign: 'center',
            lineHeight: 14,
          }}
        >
          {label}
        </Text>
      </GlassCard>
    </Pressable>
  );
}
