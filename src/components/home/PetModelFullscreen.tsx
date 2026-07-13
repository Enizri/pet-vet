import { Modal, Pressable, Text, View } from 'react-native';
import { PetModel3D } from '@/components/ui/PetModel3D';
import { colors, fonts } from '@/lib/theme';
import type { Pet } from '@/lib/types';

// Fullscreen 3D viewer: pinch-zoom/pan enabled, its own WebView instance
// (the GLB comes from the HTTP cache).
export function PetModelFullscreen({
  pet,
  visible,
  onClose,
}: {
  pet: Pet;
  visible: boolean;
  onClose: () => void;
}) {
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: colors.cardAlt }}>
        <PetModel3D species={pet.species} interactive style={{ position: 'absolute', inset: 0 }} />
        <View
          pointerEvents="box-none"
          style={{ position: 'absolute', left: 20, right: 20, bottom: 40 }}
        >
          <Text style={{ fontFamily: fonts.serif, fontSize: 30, color: colors.ink }}>
            {pet.name}
          </Text>
          <Text
            style={{ fontFamily: fonts.sans, fontSize: 12.5, color: colors.muted, marginTop: 2 }}
          >
            Drag to rotate • pinch to zoom
          </Text>
        </View>
        <Pressable
          onPress={onClose}
          hitSlop={8}
          style={{
            position: 'absolute',
            top: 64,
            right: 20,
            backgroundColor: colors.card,
            borderWidth: 1,
            borderColor: colors.gold,
            paddingVertical: 9,
            paddingHorizontal: 16,
            borderRadius: 30,
          }}
        >
          <Text
            style={{
              fontFamily: fonts.sansBold,
              fontSize: 10,
              letterSpacing: 1.3,
              color: colors.goldDeep,
            }}
          >
            CLOSE
          </Text>
        </Pressable>
      </View>
    </Modal>
  );
}
