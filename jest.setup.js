/* global jest */
// Reanimated's jest helpers: mocks entering/exiting animations (FadeInDown etc.)
// so components using them render under jest-expo.
require('react-native-reanimated').setUpTests();

// The home hero's 3D side imports this. The native module isn't there under jest.
jest.mock('react-native-webview', () => {
  const React = require('react');
  const { View } = require('react-native');
  return { WebView: (props) => React.createElement(View, props) };
});

// expo-video has no jest mock; its native view class is undefined under jest-expo
// and crashes at import time.
jest.mock('expo-video', () => ({
  useVideoPlayer: () => ({ loop: false, muted: false, play: () => {}, pause: () => {} }),
  VideoView: () => null,
}));

// AsyncStorage has no native module under jest — the i18n layer (and anything
// importing it) pulls it in at module load, so use the official in-memory mock.
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
