import js from '@eslint/js';
import globals from 'globals';
import sonarjs from 'eslint-plugin-sonarjs';
import react from 'eslint-plugin-react';
import reactHooks from 'eslint-plugin-react-hooks';

export default [
  { ignores: ['**/node_modules/**', '**/coverage/**', '**/dist/**'] },
  js.configs.recommended,
  sonarjs.configs.recommended,
  {
    files: ['server/**/*.js'],
    languageOptions: { globals: globals.node },
  },
  {
    files: ['server/test/**/*.js'],
    languageOptions: { globals: { ...globals.node, ...globals.mocha } },
    rules: { 'sonarjs/no-hardcoded-passwords': 'off', 'sonarjs/no-hardcoded-secrets': 'off' },
  },
  {
    files: ['client/**/*.{js,jsx}'],
    ...react.configs.flat.recommended,
    ...react.configs.flat['jsx-runtime'],
    plugins: { react, 'react-hooks': reactHooks },
    languageOptions: {
      ...react.configs.flat.recommended.languageOptions,
      globals: { ...globals.browser },
    },
    settings: { react: { version: 'detect' } },
    rules: {
      ...react.configs.flat.recommended.rules,
      ...react.configs.flat['jsx-runtime'].rules,
      ...reactHooks.configs.recommended.rules,
      'react/prop-types': 'off',
    },
  },
  {
    files: ['client/**/__tests__/**', 'client/**/__mocks__/**', 'client/jest.setup.js'],
    languageOptions: { globals: { ...globals.browser, ...globals.jest, ...globals.node } },
    rules: { 'sonarjs/no-hardcoded-passwords': 'off' },
  },
  { files: ['**/*.cjs'], languageOptions: { sourceType: 'commonjs', globals: globals.node } },
];
