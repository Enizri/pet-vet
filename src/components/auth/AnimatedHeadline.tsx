import { Text, TextStyle, View } from 'react-native';
import Animated, { Easing, FadeInDown } from 'react-native-reanimated';
import { colors, fonts } from '@/lib/theme';

// Word-by-word serif reveal for the welcome headline. Lines split on \n so a
// two-line headline wraps exactly where the copy intends, not where flexWrap
// decides.
export function AnimatedHeadline({
  text,
  baseDelay = 0,
  fontSize = 42,
  lineHeight = 48,
  color = colors.cream,
}: {
  text: string;
  baseDelay?: number;
  fontSize?: number;
  lineHeight?: number;
  color?: string;
}) {
  let wordIndex = 0;
  const wordStyle: TextStyle = { fontFamily: fonts.serif, fontSize, lineHeight, color };

  return (
    <View>
      {text.split('\n').map((line, li) => (
        <View key={li} style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {line.split(' ').map((word, wi) => {
            const i = wordIndex++;
            return (
              <Animated.View
                key={wi}
                entering={FadeInDown.duration(500)
                  .delay(baseDelay + i * 80)
                  .easing(Easing.out(Easing.cubic))}
              >
                <Text style={wordStyle}>
                  {word}
                  {wi < line.split(' ').length - 1 ? ' ' : ''}
                </Text>
              </Animated.View>
            );
          })}
        </View>
      ))}
    </View>
  );
}
