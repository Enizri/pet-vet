import { useSyncExternalStore } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { dismissDialog, getSnapshot, subscribe } from '@/lib/dialog-store';
import { colors, fonts, radius } from '@/lib/theme';

// Renders the in-app confirm/notify modal. Mounted once at the root layout.
export function DialogHost() {
  const req = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  const onConfirm = () => {
    const cb = req?.onConfirm;
    dismissDialog();
    cb?.();
  };

  return (
    <Modal visible={!!req} transparent animationType="fade" onRequestClose={dismissDialog}>
      <View
        style={{
          flex: 1,
          backgroundColor: 'rgba(20,18,12,0.45)',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 28,
        }}
      >
        {/* backdrop tap closes (only when there's a cancel option) */}
        <Pressable
          style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
          onPress={req?.cancelLabel ? dismissDialog : undefined}
        />
        <View
          style={{
            width: '100%',
            maxWidth: 360,
            backgroundColor: colors.card,
            borderRadius: radius.xxl,
            borderWidth: 1,
            borderColor: colors.border,
            padding: 22,
            shadowColor: '#14120C',
            shadowOpacity: 0.3,
            shadowRadius: 30,
            shadowOffset: { width: 0, height: 16 },
            elevation: 16,
          }}
        >
          <Text style={{ fontFamily: fonts.serif, fontSize: 21, color: colors.ink }}>{req?.title}</Text>
          {req?.message ? (
            <Text style={{ fontFamily: fonts.sans, fontSize: 13, lineHeight: 19, color: colors.muted, marginTop: 8 }}>
              {req.message}
            </Text>
          ) : null}

          <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 22 }}>
            {req?.cancelLabel ? (
              <Pressable
                onPress={dismissDialog}
                style={{
                  paddingVertical: 11,
                  paddingHorizontal: 18,
                  borderRadius: radius.md,
                  borderWidth: 1,
                  borderColor: colors.border,
                }}
              >
                <Text style={{ fontFamily: fonts.sansBold, fontSize: 13, color: colors.ink }}>{req.cancelLabel}</Text>
              </Pressable>
            ) : null}
            <Pressable
              onPress={onConfirm}
              style={{
                paddingVertical: 11,
                paddingHorizontal: 18,
                borderRadius: radius.md,
                backgroundColor: req?.destructive ? colors.danger : colors.forest,
              }}
            >
              <Text style={{ fontFamily: fonts.sansBold, fontSize: 13, color: colors.cream }}>{req?.confirmLabel}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}
