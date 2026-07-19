/* global jest */
// Reanimated's jest helpers: mocks entering/exiting animations (FadeInDown etc.)
// so components using them render under jest-expo.
require('react-native-reanimated').setUpTests();

// expo-video has no jest mock; its native view class is undefined under jest-expo
// and crashes at import time.
jest.mock('expo-video', () => ({
  useVideoPlayer: () => ({ loop: false, muted: false, play: () => {}, pause: () => {} }),
  VideoView: () => null,
}));
