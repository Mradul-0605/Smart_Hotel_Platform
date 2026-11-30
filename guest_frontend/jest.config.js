module.exports = {
  preset: 'jest-expo',
  setupFiles: ['react-native-gesture-handler/jestSetup'],
  // Several dependencies (react-redux, @reduxjs/toolkit, immer, lucide-react-native,
  // react-navigation, etc.) ship ESM-only builds and need to be transformed by Babel
  // instead of being skipped, so we don't exclude any node_modules here.
  transformIgnorePatterns: [],
  transform: {
    '\\.[jt]sx?$': 'babel-jest',
    '\\.mjs$': 'babel-jest',
  },
};
