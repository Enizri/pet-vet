/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo',
  // react-native-worklets ships a resolver that swaps in its JS build under jest;
  // without it Reanimated 4 throws "Native part of Worklets doesn't seem to be
  // initialized" at import time.
  resolver: 'react-native-worklets/jest/resolver.js',
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
  testMatch: ['<rootDir>/src/__tests__/**/*.test.{ts,tsx}'],
  moduleNameMapper: {
    '^@/assets/(.*)$': '<rootDir>/assets/$1',
    '^@/(.*)$': '<rootDir>/src/$1',
    // jest-expo resolves lucide's "react-native" export condition to an ESM
    // .mjs bundle jest can't parse (it isn't in the preset's transform
    // allowlist). Point at the CJS build — cheaper than babel-transforming
    // ~1500 icon modules. Metro is unaffected; this is jest-only.
    '^lucide-react-native$': '<rootDir>/node_modules/lucide-react-native/dist/cjs/lucide-react-native.js',
  },
  collectCoverageFrom: ['src/lib/**/*.ts'],
};
