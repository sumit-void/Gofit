import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    env: { TZ: 'Asia/Kolkata' },
  },
  resolve: { alias: { 'react-native': new URL('./tests/reactNative.ts', import.meta.url).pathname } },
});
