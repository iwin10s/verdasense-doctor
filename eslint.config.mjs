import { readdirSync } from 'node:fs';

import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';
import simpleImportSort from 'eslint-plugin-simple-import-sort';

import noArbitraryValues from './eslint-rules/no-arbitrary-values.js';
import noUnknownTokenClasses from './eslint-rules/no-unknown-token-classes.js';

const RELATIVE_PARENT = { group: ['../*'], message: 'Use the @/ alias (architecture §2.11).' };
/** Every folder under features/ (read at lint time, so new features are covered). */
const FEATURES = readdirSync(new URL('./features', import.meta.url), { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name);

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
    // Deno entry points (URL imports, Deno globals); the logic is in handler.ts.
    'supabase/functions/*/index.ts',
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
      'no-restricted-imports': ['error', { patterns: [RELATIVE_PARENT] }],
    },
  },
  // Layers (architecture §2): app → features → components → lib/styles; data
  // below features. A feature never imports another feature; lower layers
  // never import features or app.
  ...FEATURES.map((feature) => ({
    files: [`features/${feature}/**/*.{ts,tsx}`],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            RELATIVE_PARENT,
            {
              group: ['@/features/*', `!@/features/${feature}`, `!@/features/${feature}/**`],
              message:
                'A feature never imports another feature; move shared code down (architecture §2).',
            },
          ],
        },
      ],
    },
  })),
  {
    files: [
      'components/**/*.{ts,tsx}',
      'lib/**/*.{ts,tsx}',
      'data/**/*.{ts,tsx}',
      'styles/**/*.{ts,tsx}',
    ],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            RELATIVE_PARENT,
            {
              group: ['@/features/*', '@/app/*'],
              message: 'Lower layers never import features or app (architecture §2).',
            },
          ],
        },
      ],
    },
  },
]);
