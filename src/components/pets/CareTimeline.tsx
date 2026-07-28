import { Text, View } from 'react-native';
import { AttachmentRow } from '@/components/pets/AttachmentRow';
import { GlassCard } from '@/components/ui/GlassCard';
import { IconChip } from '@/components/ui/IconChip';
import { SectionTitle } from '@/components/ui/SectionTitle';
import { formatLongDate } from '@/lib/format';
import { t } from '@/lib/i18n';
import { CareIconMap } from '@/lib/icons';
import { colors, fonts } from '@/lib/theme';
import type { CareEvent } from '@/lib/types';

export function CareTimeline({ events }: { events: CareEvent[] }) {
  return (
    <>
      <View style={{ marginTop: 20 }}>
        <SectionTitle title={t('petCard.careTimeline')} />
      </View>
      <GlassCard style={{ marginTop: 12, paddingVertical: 4 }}>
        {events.length === 0 ? (
          <Text style={{ fontFamily: fonts.sans, fontSize: 12.5, color: colors.muted, padding: 12 }}>
            {t('petCard.noCareHistory')}
          </Text>
        ) : (
          events.map((e, i) => {
            const Icon = CareIconMap[e.icon] ?? CareIconMap.star;
            return (
              <View key={e.id} style={{ flexDirection: 'row', gap: 13, paddingVertical: 13 }}>
                <View style={{ alignItems: 'center' }}>
                  <IconChip size={34} rounded={17}>
                    <Icon size={16} color={colors.goldDeep} strokeWidth={1.7} />
                  </IconChip>
                  {i < events.length - 1 ? (
                    <View
                      style={{
                        flex: 1,
                        width: 1.5,
                        backgroundColor: colors.borderAlt,
                        marginTop: 4,
                      }}
                    />
                  ) : null}
                </View>
                <View style={{ flex: 1, flexDirection: 'row', justifyContent: 'space-between' }}>
                  <View style={{ flex: 1, paddingRight: 8 }}>
                    <Text style={{ fontFamily: fonts.sansBold, fontSize: 13, color: colors.ink }}>{e.title}</Text>
                    {e.subtitle ? (
                      <Text
                        style={{
                          fontFamily: fonts.sans,
                          fontSize: 11,
                          color: colors.muted,
                          marginTop: 2,
                        }}
                      >
                        {e.subtitle}
                      </Text>
                    ) : null}
                    {/* The vet files lab results and discharge notes against a
                        record; the owner opens them from the same row. Coalesced
                        because a database still short of 0008 returns rows with
                        no such column at all. */}
                    {(e.attachment_paths ?? []).map((path) => (
                      <AttachmentRow key={path} path={path} />
                    ))}
                  </View>
                  <Text style={{ fontFamily: fonts.sans, fontSize: 11, color: colors.muted2 }}>
                    {formatLongDate(e.occurred_at)}
                  </Text>
                </View>
              </View>
            );
          })
        )}
      </GlassCard>
    </>
  );
}
