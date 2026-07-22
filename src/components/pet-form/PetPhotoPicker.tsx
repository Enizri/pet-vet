import { Image } from 'expo-image';
import { ActivityIndicator, Pressable, ScrollView, View } from 'react-native';
import { Camera, Paw, X } from '@/lib/icons';
import { colors } from '@/lib/theme';

const TILE = 84;

// Horizontal photo gallery editor: existing photos (first = cover, shown with
// a coral frame) + an add tile. Remove via the X badge on each photo.
export function PetPhotoPicker({
  photoUrls,
  uploading,
  onAdd,
  onRemove,
}: {
  photoUrls: string[];
  uploading: boolean;
  onAdd: () => void;
  onRemove: (index: number) => void;
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ marginBottom: 22 }}
      contentContainerStyle={{ gap: 10, paddingVertical: 6, paddingHorizontal: 2 }}
    >
      {photoUrls.map((url, i) => (
        <View key={url}>
          <View
            style={{
              width: TILE,
              height: TILE,
              borderRadius: 22,
              overflow: 'hidden',
              borderWidth: i === 0 ? 2 : 0,
              borderColor: colors.forest,
              backgroundColor: colors.cardAlt,
            }}
          >
            <Image source={{ uri: url }} style={{ width: '100%', height: '100%' }} contentFit="cover" />
          </View>
          <Pressable
            onPress={() => onRemove(i)}
            hitSlop={8}
            style={{
              position: 'absolute',
              top: -6,
              right: -6,
              width: 24,
              height: 24,
              borderRadius: 12,
              backgroundColor: colors.ink,
              alignItems: 'center',
              justifyContent: 'center',
              borderWidth: 2,
              borderColor: colors.bg,
            }}
          >
            <X size={12} color={colors.cream} strokeWidth={2.2} />
          </Pressable>
        </View>
      ))}
      <Pressable
        onPress={onAdd}
        disabled={uploading}
        style={{
          width: TILE,
          height: TILE,
          borderRadius: 22,
          backgroundColor: colors.cardAlt,
          alignItems: 'center',
          justifyContent: 'center',
          borderWidth: 1,
          borderColor: colors.borderSoft,
          borderStyle: 'dashed',
        }}
      >
        {uploading ? (
          <ActivityIndicator color={colors.forest} />
        ) : photoUrls.length === 0 ? (
          <Paw size={30} color={colors.sand} />
        ) : (
          <Camera size={24} color={colors.goldDeep} strokeWidth={1.7} />
        )}
      </Pressable>
    </ScrollView>
  );
}
