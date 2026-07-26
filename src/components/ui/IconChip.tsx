import { type ReactNode } from 'react';
import { View } from 'react-native';

// Square slot around an icon. No fill of its own by default: a tinted tile on a
// card is a second surface tone inside a surface, which reads as a stray block
// rather than an icon. Pass `bg` where the chip *is* the object (a chat avatar,
// a selected service).

export function IconChip({
  children,
  size = 42,
  rounded = 13,
  bg,
}: {
  children: ReactNode;
  size?: number;
  rounded?: number;
  bg?: string;
}) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: rounded,
        backgroundColor: bg,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {children}
    </View>
  );
}
