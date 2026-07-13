import { type ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { IconChip } from '@/components/ui/IconChip';
import { CalendarPlus, FileText, Phone } from '@/lib/icons';
import { colors, fonts, radius } from '@/lib/theme';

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
      <QuickAction label={'Book\nAppointment'} onPress={onBook}>
        <CalendarPlus size={21} color={colors.gold} strokeWidth={1.6} />
      </QuickAction>
      <QuickAction label={'Consultation\nCall'} onPress={onCall}>
        <Phone size={21} color={colors.gold} strokeWidth={1.6} />
      </QuickAction>
      <QuickAction label={'Health\nRecords'} onPress={onRecords}>
        <FileText size={21} color={colors.gold} strokeWidth={1.6} />
      </QuickAction>
    </View>
  );
}

function QuickAction({
  label,
  onPress,
  children,
}: {
  label: string;
  onPress: () => void;
  children: ReactNode;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={{
        flex: 1,
        backgroundColor: colors.card,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.xl,
        paddingVertical: 16,
        paddingHorizontal: 6,
        alignItems: 'center',
        gap: 10,
      }}
    >
      <IconChip>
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
    </Pressable>
  );
}
