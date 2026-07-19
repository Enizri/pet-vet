import { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { colors, fonts, radius, sp } from '@/lib/theme';

// Role choice pill on the welcome screen — Granola-style solid white pill with
// an icon chip left and a centered label. Presentation only: picking a pill
// navigates with an intent param; it never sets a role (see welcome.tsx).
export function RoleCard({ icon, label, onPress }: { icon: ReactNode; label: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        height: 54,
        backgroundColor: colors.card,
        borderRadius: radius.pill,
        paddingHorizontal: sp(3),
        shadowColor: '#000',
        shadowOpacity: 0.18,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 4 },
        elevation: 4,
        transform: [{ scale: pressed ? 0.97 : 1 }],
      })}
    >
      <View
        style={{
          width: 32,
          height: 32,
          borderRadius: 16,
          backgroundColor: 'rgba(169,143,95,0.16)',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {icon}
      </View>
      {/* marginRight offsets the chip so the label sits optically centered. */}
      <Text
        style={{
          flex: 1,
          textAlign: 'center',
          marginRight: 32,
          fontFamily: fonts.sansBold,
          fontSize: 15,
          color: colors.ink,
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}
