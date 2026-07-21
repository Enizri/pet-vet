import { Pressable, Text, View } from 'react-native';
import { fonts, useTheme } from '@/lib/theme';

export function SectionTitle({
  title,
  action,
  onAction,
  size = 19,
}: {
  title: string;
  action?: string;
  onAction?: () => void;
  size?: number;
}) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'baseline',
      }}
    >
      <Text style={{ fontFamily: fonts.serif, fontSize: size, color: colors.ink }}>{title}</Text>
      {action ? (
        <Pressable onPress={onAction} hitSlop={8}>
          <Text
            style={{
              fontFamily: fonts.sansBold,
              fontSize: 10,
              letterSpacing: 0.8,
              color: colors.gold,
            }}
          >
            {action}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}
