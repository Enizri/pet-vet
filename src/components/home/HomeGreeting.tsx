import { Pressable, Text, View } from 'react-native';
import { t } from '@/lib/i18n';
import { colors, fonts, radius } from '@/lib/theme';

// Greeting block under the hero: booking pill on the leading side, name +
// time-of-day line opposite it. `row` flips with I18nManager, so the pill
// stays on the leading side in both directions.
export function HomeGreeting({ name, onBook }: { name: string; onBook: () => void }) {
  const hour = new Date().getHours();
  const partOfDay = hour < 12 ? 'home.greetingMorning' : hour < 18 ? 'home.greetingAfternoon' : 'home.greetingEvening';

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 22 }}>
      <Pressable
        onPress={onBook}
        // ponytail: fake glass — translucent graphite + a light hairline rim.
        // Real backdrop blur needs expo-blur; not worth a dep over a flat bg.
        style={({ pressed }) => ({
          backgroundColor: pressed ? 'rgba(28,28,30,0.78)' : 'rgba(28,28,30,0.68)',
          borderWidth: 1,
          borderColor: 'rgba(255,255,255,0.22)',
          borderRadius: radius.pill,
          paddingVertical: 14,
          paddingHorizontal: 25,
          marginEnd: 12,
          shadowColor: '#000',
          shadowOpacity: 0.12,
          shadowRadius: 10,
          shadowOffset: { width: 0, height: 4 },
        })}
      >
        <Text style={{ fontFamily: fonts.sansBold, fontSize: 13, color: colors.cream }}>{t('home.bookVisit')}</Text>
      </Pressable>

      <View style={{ flex: 1, alignItems: 'flex-end' }}>
        <Text style={{ fontFamily: fonts.serif, fontSize: 25, color: colors.ink }} numberOfLines={1}>
          {t('home.helloName', { name })}
        </Text>
        <Text style={{ fontFamily: fonts.sans, fontSize: 13.5, color: colors.muted, marginTop: 2 }}>
          {t(partOfDay)}
        </Text>
      </View>
    </View>
  );
}
