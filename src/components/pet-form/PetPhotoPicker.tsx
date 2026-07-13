import { Image } from 'expo-image';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { Camera, Paw } from '@/lib/icons';
import { colors } from '@/lib/theme';

export function PetPhotoPicker({
  photoUrl,
  uploading,
  onPress,
}: {
  photoUrl: string | null;
  uploading: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={{ alignSelf: 'center', marginBottom: 22 }}>
      <View
        style={{
          width: 104,
          height: 104,
          borderRadius: 28,
          backgroundColor: colors.cardAlt,
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
        }}
      >
        {photoUrl ? (
          <Image
            source={{ uri: photoUrl }}
            style={{ width: 104, height: 104 }}
            contentFit="cover"
          />
        ) : (
          <Paw size={40} color={colors.sand} />
        )}
        {uploading ? (
          <View
            style={{
              position: 'absolute',
              inset: 0,
              backgroundColor: 'rgba(20,18,12,0.4)',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <ActivityIndicator color={colors.cream} />
          </View>
        ) : null}
      </View>
      <View
        style={{
          position: 'absolute',
          right: -4,
          bottom: -4,
          width: 36,
          height: 36,
          borderRadius: 18,
          backgroundColor: colors.forest,
          alignItems: 'center',
          justifyContent: 'center',
          borderWidth: 3,
          borderColor: colors.bg,
        }}
      >
        <Camera size={17} color={colors.cream} strokeWidth={1.7} />
      </View>
    </Pressable>
  );
}
