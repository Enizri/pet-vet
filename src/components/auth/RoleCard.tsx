import { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { ChevronRight } from '@/lib/icons';
import { colors, fonts, radius, sp } from '@/lib/theme';

// Role choice card on the welcome screen. Presentation only — picking a card
// navigates with an intent param; it never sets a role (see welcome.tsx).
export function RoleCard({
  icon,
  title,
  subtitle,
  onPress,
}: {
  icon: ReactNode;
  title: string;
  subtitle: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: sp(3),
        backgroundColor: 'rgba(251,247,239,0.95)',
        borderRadius: radius.lg,
        borderWidth: 1,
        borderColor: colors.border,
        paddingVertical: sp(3.5),
        paddingHorizontal: sp(4),
        transform: [{ scale: pressed ? 0.98 : 1 }],
      })}
    >
      <View
        style={{
          width: 36,
          height: 36,
          borderRadius: 18,
          backgroundColor: 'rgba(169,143,95,0.18)',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {icon}
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: fonts.sansBold, fontSize: 15, color: colors.ink }}>{title}</Text>
        <Text style={{ fontFamily: fonts.sans, fontSize: 12, color: colors.muted, marginTop: 1 }}>{subtitle}</Text>
      </View>
      <ChevronRight size={18} color={colors.muted2} />
    </Pressable>
  );
}
