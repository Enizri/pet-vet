import { Image } from 'expo-image';
import { Text, View } from 'react-native';
import { fonts, useTheme } from '@/lib/theme';

function initialsOf(name?: string | null): string {
  if (!name) return '🐾';
  return name
    .trim()
    .split(/\s+/)
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

export function Avatar({
  uri,
  name,
  size = 46,
  rounded,
}: {
  uri?: string | null;
  name?: string | null;
  size?: number;
  rounded?: number;
}) {
  const { colors } = useTheme();
  const borderRadius = rounded ?? size / 2;
  if (uri) {
    return (
      <Image
        source={{ uri }}
        style={{ width: size, height: size, borderRadius, backgroundColor: colors.cardAlt }}
        contentFit="cover"
        transition={200}
      />
    );
  }
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius,
        backgroundColor: colors.cardAlt,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text style={{ fontFamily: fonts.serif, color: colors.goldDeep, fontSize: size * 0.34 }}>{initialsOf(name)}</Text>
    </View>
  );
}
