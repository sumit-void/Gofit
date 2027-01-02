const { defineConfig } = require('eslint/config');
const expo = require('eslint-config-expo/flat');

module.exports = defineConfig([
  { ignores: ['android/**', 'ios/**', 'dist/**', 'credentials/**', '.expo/**', 'e2e/.out/**'] },
  expo,
  {
    rules: {
      // For the React Compiler, which this app doesn't use. They reject the usual React Native animation code.
      'react-hooks/refs': 'off',
      'react-hooks/purity': 'off',
      'react-hooks/set-state-in-effect': 'off',
      // Effects that run once when a sheet opens leave values out on purpose, so this only warns.
      'react-hooks/exhaustive-deps': 'warn',
      // Text in React Native isn't HTML.
      'react/no-unescaped-entities': 'off',
      // TypeScript already checks imports.
      'import/namespace': 'off',
    },
  },
]);
