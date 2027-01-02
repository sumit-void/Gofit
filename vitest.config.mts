import { defineConfig } from 'vitest/config';

const mock = (name: string) => new URL(`./tests/mocks/${name}.ts`, import.meta.url).pathname;

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    env: { TZ: 'Asia/Kolkata' },
  },
  // Phone-only modules are swapped for small stand-ins, so the real app logic runs in plain Node.
  resolve: {
    alias: {
      'react-native': mock('reactNative'),
      '@react-native-async-storage/async-storage': mock('asyncStorage'),
      expo: mock('expo'),
    },
  },
});
