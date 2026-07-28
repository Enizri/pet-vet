import { View, type ViewStyle } from 'react-native';
import { Tile } from '@/components/more/ProfileTiles';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { SectionTitle } from '@/components/ui/SectionTitle';
import { useAuth } from '@/lib/auth';
import { t } from '@/lib/i18n';
import { vetOperations } from '@/lib/vetOperations';

// Everything the clinic can do, one tap from any tab (the filled + in the bar).
// Same sectioned tile grid as the account tab — see the comment there.
const tileStyle: ViewStyle = { flexBasis: '30%', maxWidth: '32%' };
const gridStyle: ViewStyle = { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 12 };

export default function VetOperations() {
  const { role } = useAuth();

  return (
    <Screen>
      <ScreenHeader title={t('vet.allOps')} />
      {vetOperations(role).map((section) => (
        <View key={section.title} style={{ marginTop: 20 }}>
          <SectionTitle title={section.title} />
          <View style={gridStyle}>
            {section.items.map((op) => (
              <Tile
                key={op.key}
                Icon={op.Icon}
                label={op.label}
                style={tileStyle}
                badge={op.soon ? t('vet.soonBadge') : undefined}
                dim={op.soon}
                onPress={op.onPress}
              />
            ))}
          </View>
        </View>
      ))}
    </Screen>
  );
}
