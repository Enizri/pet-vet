import { Text, View } from 'react-native';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { IconChip } from '@/components/ui/IconChip';
import { dueLabel } from '@/lib/format';
import { Paw, ReminderIconMap } from '@/lib/icons';
import { colors, fonts } from '@/lib/theme';
import type { Reminder } from '@/lib/types';

export function RemindersList({ reminders }: { reminders: Reminder[] }) {
  return (
    <View style={{ marginTop: 18 }}>
      <Text style={{ fontFamily: fonts.sansBold, fontSize: 13, color: colors.ink }}>Upcoming</Text>
      <View style={{ gap: 10, marginTop: 12 }}>
        {reminders.length === 0 ? (
          <Text style={{ fontFamily: fonts.sans, fontSize: 12.5, color: colors.muted }}>
            No reminders yet.
          </Text>
        ) : (
          reminders.map((r) => {
            const Icon = ReminderIconMap[r.icon] ?? ReminderIconMap.calendar;
            return (
              <Card
                key={r.id}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 13, padding: 13 }}
              >
                <IconChip size={40} rounded={12}>
                  <Icon size={19} color={colors.goldDeep} strokeWidth={1.6} />
                </IconChip>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: fonts.sansBold, fontSize: 13, color: colors.ink }}>
                    {r.title}
                  </Text>
                  {r.subtitle ? (
                    <Text
                      style={{
                        fontFamily: fonts.sans,
                        fontSize: 10.5,
                        color: colors.muted,
                        marginTop: 2,
                      }}
                    >
                      {r.subtitle}
                    </Text>
                  ) : null}
                </View>
                <Badge label={dueLabel(r.due_at)} />
              </Card>
            );
          })
        )}
      </View>

      <Card
        style={{
          marginTop: 16,
          backgroundColor: colors.promoBg,
          borderColor: colors.borderSoft,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
        }}
      >
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: fonts.serifItalic, fontSize: 15, color: colors.promoInk }}>
            Never miss a moment of care.
          </Text>
          <Text
            style={{
              fontFamily: fonts.sans,
              fontSize: 11,
              color: colors.muted,
              marginTop: 3,
              lineHeight: 16,
            }}
          >
            We&apos;ll gently remind you so your pet stays happy and healthy.
          </Text>
        </View>
        <Paw size={34} color={colors.sand} />
      </Card>
    </View>
  );
}
