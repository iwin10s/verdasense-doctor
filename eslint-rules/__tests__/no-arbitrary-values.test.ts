import { RuleTester } from 'eslint';

import rule from '@/eslint-rules/no-arbitrary-values.js';

// RuleTester picks up Vitest's global describe/it (globals: true).

const tester = new RuleTester({
  languageOptions: {
    ecmaVersion: 2022,
    sourceType: 'module',
    parserOptions: { ecmaFeatures: { jsx: true } },
  },
});

tester.run('no-arbitrary-values', rule, {
  valid: [
    { code: '<p className="text-body-sm text-secondary p-16 rounded-lg" />' },
    { code: 'cn("bg-primary", isOn && "text-on-primary")' },
    { code: 'const label = "Item [draft]";' },
    {
      code: 'cva("rounded-lg", { variants: { tone: { success: "bg-success-bg text-success" } } })',
    },
  ],
  invalid: [
    { code: '<p className="text-[13px]" />', errors: [{ messageId: 'arbitrary' }] },
    { code: '<p className={`p-4 bg-[#64748B]`} />', errors: [{ messageId: 'arbitrary' }] },
    { code: 'cn("rounded-lg", ok ? "rounded-[10px]" : "")', errors: [{ messageId: 'arbitrary' }] },
    { code: '<p className="hover:w-[240px]" />', errors: [{ messageId: 'arbitrary' }] },
    { code: '<div className="[mask-type:luminance]" />', errors: [{ messageId: 'arbitrary' }] },
    {
      code: 'cva("p-8", { variants: { size: { sm: "text-[11px]" } } })',
      errors: [{ messageId: 'arbitrary' }],
    },
    { code: '<p style={{ color: "red" }} />', errors: [{ messageId: 'style' }] },
  ],
});
