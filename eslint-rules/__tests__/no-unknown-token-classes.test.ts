import { RuleTester } from 'eslint';

import rule from '@/eslint-rules/no-unknown-token-classes.js';

// RuleTester picks up Vitest's global describe/it (globals: true).
const tester = new RuleTester({
  languageOptions: {
    ecmaVersion: 2022,
    sourceType: 'module',
    parserOptions: { ecmaFeatures: { jsx: true } },
  },
});

tester.run('no-unknown-token-classes', rule, {
  valid: [
    { code: '<p className="text-body-sm text-secondary bg-surface p-md gap-sm rounded-lg" />' },
    {
      code: '<p className="hover:bg-surface-subtle focus-visible:ring-2 ring-primary border border-border" />',
    },
    {
      code: '<p className="w-sidebar h-touch min-w-none w-full max-w-content size-avatar-md text-center" />',
    },
    {
      code: '<p className="border-b border-divider rounded-full rounded-t-lg -mt-xs bg-primary/10" />',
    },
    { code: 'cn("px-md py-sm", isOn && "bg-primary text-on-primary")' },
    {
      code: 'cva("rounded-md", { variants: { tone: { danger: "bg-danger-bg text-danger border-danger-border" } } })',
    },
    { code: '<p className="flex items-center justify-between font-semibold truncate" />' },
    { code: '<p className="absolute top-1/2 -translate-y-1/2 w-1/2 bg-primary/10" />' },
  ],
  invalid: [
    { code: '<p className="text-blue-500" />', errors: [{ messageId: 'unknown' }] },
    // The default spacing scale is reset: `-0` compiles to nothing (use `-none`).
    { code: '<p className="min-w-0" />', errors: [{ messageId: 'unknown' }] },
    {
      code: '<p className="gap-0 inset-0" />',
      errors: [{ messageId: 'unknown' }, { messageId: 'unknown' }],
    },
    { code: '<p className="p-13" />', errors: [{ messageId: 'unknown' }] },
    { code: '<p className="w-72" />', errors: [{ messageId: 'unknown' }] },
    { code: '<p className="rounded-3xl" />', errors: [{ messageId: 'unknown' }] },
    { code: '<p className="tracking-wider" />', errors: [{ messageId: 'unknown' }] },
    { code: '<p className="leading-loose" />', errors: [{ messageId: 'unknown' }] },
    { code: '<p className="bg-blue-500/20" />', errors: [{ messageId: 'unknown' }] },
    { code: '<p className="hover:bg-slate-200" />', errors: [{ messageId: 'unknown' }] },
    {
      code: 'cn("gap-4", "border-emerald-200")',
      errors: [{ messageId: 'unknown' }, { messageId: 'unknown' }],
    },
  ],
});
