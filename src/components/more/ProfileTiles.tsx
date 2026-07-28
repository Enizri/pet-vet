import { type ComponentType } from 'react';
import { Pressable, Text, View, type ViewStyle } from 'react-native';
import { Avatar } from '@/components/ui/Avatar';
import { GlassCard } from '@/components/ui/GlassCard';
import { IconChip } from '@/components/ui/IconChip';
import { t } from '@/lib/i18n';
import { Settings, SquarePen, Users, type IconProps } from '@/lib/icons';
import { fonts, radius, useTheme } from '@/lib/theme';

// The menu's front matter: who you're signed in as, then three account tiles.
// Each tile pushes its own screen (app/account/[panel].tsx) — the value here is
// that screen's `panel` param.
export type MorePanel = 'access' | 'settings' | 'details';

export function ProfileTiles({
  name,
  email,
  onSelect,
}: {
  name: string;
  email?: string;
  onSelect: (panel: MorePanel) => void;
}) {
  const { colors } = useTheme();

  return (
    <View>
      <View style={{ alignItems: 'center', gap: 8, marginBottom: 20 }}>
        <Avatar name={name} size={78} />
        <Text style={{ fontFamily: fonts.serif, fontSize: 22, color: colors.ink }} numberOfLines={1}>
          {name}
        </Text>
        {email ? (
          <Text style={{ fontFamily: fonts.sans, fontSize: 12, color: colors.muted }} numberOfLines={1}>
            {email}
          </Text>
        ) : null}
      </View>

      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Tile Icon={Users} label={t('more.tileAccess')} onPress={() => onSelect('access')} />
        <Tile Icon={Settings} label={t('more.tileSettings')} onPress={() => onSelect('settings')} />
        <Tile Icon={SquarePen} label={t('more.tileDetails')} onPress={() => onSelect('details')} />
      </View>
    </View>
  );
}

// Also the building block of the vet account tab's sectioned tile grid.
export function Tile({
  Icon,
  label,
  onPress,
  style,
  badge,
  dim,
}: {
  Icon: ComponentType<IconProps>;
  label: string;
  onPress: () => void;
  style?: ViewStyle;
  // Corner pill (e.g. "soon"), and the muted treatment that goes with it.
  badge?: string;
  dim?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [{ flex: 1, opacity: pressed ? 0.65 : dim ? 0.55 : 1 }, style]}
      accessibilityRole="button"
      accessibilityLabel={badge ? `${label} — ${badge}` : label}
    >
      {/* Over the card, not inside it: GlassCard clips, and Android clips
          anything drawn outside the Pressable — so the insets stay positive. */}
      {badge ? (
        <View
          style={{
            position: 'absolute',
            top: 4,
            insetInlineEnd: 4,
            zIndex: 1,
            paddingHorizontal: 7,
            paddingVertical: 2,
            borderRadius: radius.pill,
            backgroundColor: colors.cardAlt,
            borderWidth: 1,
            borderColor: colors.border,
          }}
        >
          <Text style={{ fontFamily: fonts.sansBold, fontSize: 9, color: colors.muted }}>{badge}</Text>
        </View>
      ) : null}
      <GlassCard style={{ paddingVertical: 14, paddingHorizontal: 8, alignItems: 'center', gap: 9, minHeight: 104 }}>
        <IconChip size={40} rounded={12}>
          <Icon size={19} color={colors.gold} strokeWidth={1.6} />
        </IconChip>
        <Text
          numberOfLines={2}
          style={{
            fontFamily: fonts.sansMed,
            fontSize: 11,
            lineHeight: 14,
            color: colors.ink,
            textAlign: 'center',
          }}
        >
          {label}
        </Text>
      </GlassCard>
    </Pressable>
  );
}
