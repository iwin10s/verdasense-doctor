import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';
import simpleImportSort from 'eslint-plugin-simple-import-sort';

import noArbitraryValues from './eslint-rules/no-arbitrary-values.js';
import noUnknownTokenClasses from './eslint-rules/no-unknown-token-classes.js';

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([
    '.next/**',
    '.next-*/**',
    'node_modules/**',
    'playwright-report/**',
    'test-results/**',
    'next-env.d.ts',
  ]),
  {
    plugins: {
      'simple-import-sort': simpleImportSort,
      verdasense: {
        rules: {
          'no-arbitrary-values': noArbitraryValues,
          'no-unknown-token-classes': noUnknownTokenClasses,
        },
      },
    },
    rules: {
      'simple-import-sort/imports': 'error',
      'simple-import-sort/exports': 'error',
      'verdasense/no-arbitrary-values': 'error',
      'verdasense/no-unknown-token-classes': 'error',
      '@typescript-eslint/no-explicit-any': 'error',
      // Props split off before spreading the rest (TextField) are intentionally unused.
      '@typescript-eslint/no-unused-vars': ['error', { ignoreRestSiblings: true }],
      '@typescript-eslint/ban-ts-comment': 'error',
      'no-restricted-imports': [
        'error',
        { patterns: [{ group: ['../*'], message: 'Use the @/ alias (architecture §2.11).' }] },
      ],
    },
  },
]);
