import { usePathname, useRouter } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { CountBadge } from '@/components/ui/CountBadge';
import { useAuth } from '@/lib/auth';
import { Paw } from '@/lib/icons';
import { navForRole } from '@/lib/nav';
import { SIDEBAR_WIDTH, useResponsive } from '@/lib/responsive';
import { colors, fonts } from '@/lib/theme';
import { useUnread } from '@/lib/unread';

// Persistent desktop-web left sidebar, rendered once at the ROOT layout so it
// stays visible on every screen — including pushed screens like chat and
// appointment detail. Hidden on phones (bottom tab bar there) and when signed out.
export function SideNav() {
  const { isDesktop } = useResponsive();
  const { session, role } = useAuth();
  const { total: unread } = useUnread();
  const router = useRouter();
  const pathname = usePathname();

  if (!isDesktop || !session || !role) return null;

  const items = navForRole(role);

  return (
    <View
      style={{
        width: SIDEBAR_WIDTH,
        backgroundColor: colors.forest,
        paddingTop: 34,
        paddingHorizontal: 18,
        borderRightWidth: 1,
        borderRightColor: 'rgba(0,0,0,0.15)',
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 8, marginBottom: 30 }}>
        <Paw size={26} color={colors.gold} />
        <Text style={{ fontFamily: fonts.serif, fontSize: 20, color: colors.cream }}>Preferred Paws</Text>
      </View>

      <View style={{ gap: 6 }}>
        {items.map((item) => {
          // Active for the exact tab route, plus the detail screens reached from it.
          const active =
            pathname === `/${item.name}` ||
            (item.name === 'messages' && pathname.startsWith('/chat')) ||
            (item.name === 'appointments' && pathname.startsWith('/appointment')) ||
            (item.name === 'more' && pathname.startsWith('/pet'));
          const color = active ? colors.cream : 'rgba(241,236,222,0.62)';
          const Icon = item.Icon;
          return (
            <Pressable
              key={item.name}
              onPress={() => router.navigate(item.href as never)}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 13,
                paddingVertical: 12,
                paddingHorizontal: 12,
                borderRadius: 12,
                backgroundColor: active ? 'rgba(241,236,222,0.13)' : 'transparent',
              }}
            >
              <Icon size={20} color={color} strokeWidth={1.7} />
              <Text style={{ fontFamily: active ? fonts.sansBold : fonts.sansMed, fontSize: 14, color, flex: 1 }}>
                {item.label}
              </Text>
              {item.name === 'messages' ? <CountBadge count={unread} /> : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
