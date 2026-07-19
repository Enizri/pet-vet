import { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { ChevronRight } from '@/lib/icons';
import { fonts, radius, sp } from '@/lib/theme';

// Role choice tile on the welcome screen — dark glass over the video scrim.
// Presentation only: picking a tile navigates with an intent param; it never
// sets a role (see welcome.tsx).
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
        flex: 1,
        backgroundColor: pressed ? 'rgba(245,239,227,0.2)' : 'rgba(245,239,227,0.12)',
        borderRadius: radius.xl,
        borderWidth: 1,
        borderColor: 'rgba(241,236,222,0.22)',
        padding: sp(4),
        gap: sp(2.5),
        transform: [{ scale: pressed ? 0.97 : 1 }],
      })}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View
          style={{
            width: 40,
            height: 40,
            borderRadius: 20,
            backgroundColor: 'rgba(169,143,95,0.28)',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {icon}
        </View>
        <ChevronRight size={16} color="rgba(241,236,222,0.55)" />
      </View>
      <View>
        <Text style={{ fontFamily: fonts.sansBold, fontSize: 15, color: '#F1ECDE' }}>{title}</Text>
        <Text
          style={{
            fontFamily: fonts.sans,
            fontSize: 11.5,
            lineHeight: 15,
            color: 'rgba(241,236,222,0.65)',
            marginTop: 2,
          }}
        >
          {subtitle}
        </Text>
      </View>
    </Pressable>
  );
}
