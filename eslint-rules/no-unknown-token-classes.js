/**
 * Flags Tailwind classes whose value isn't a design token: unknown colours
 * (`text-blue-500`), numeric or unknown spacing and sizes (`p-13`, `w-72`)
 * and unknown radii (`rounded-3xl`). Tailwind's defaults are reset in
 * app/globals.css, so such classes would silently render nothing.
 *
 * Token names are read from the @theme block in app/globals.css (the same
 * values as styles/tokens.ts). Checked: `className` and string arguments of
 * cn(), cva(), clsx(), twMerge(), as in no-arbitrary-values.
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const CSS_PATH = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../app/globals.css');

function loadTokens() {
  const css = readFileSync(CSS_PATH, 'utf8');
  const names = (prefix) =>
    new Set(
      [...css.matchAll(new RegExp(`--${prefix}-([a-z0-9-]+):`, 'g'))]
        .map((m) => m[1])
        .filter((n) => !n.includes('--')),
    );
  const text = new Set(
    [...css.matchAll(/--text-([a-z0-9-]+):/g)].map((m) => m[1]).filter((n) => !n.includes('--')),
  );
  return {
    colors: names('color'),
    text,
    spacing: names('spacing'),
    radius: names('radius'),
    tracking: names('tracking'),
    leading: names('leading'),
  };
}

const TEXT_KEYWORDS = new Set([
  'left',
  'center',
  'right',
  'justify',
  'start',
  'end',
  'wrap',
  'nowrap',
  'balance',
  'pretty',
  'ellipsis',
  'clip',
]);
const BG_KEYWORDS = new Set([
  'none',
  'fixed',
  'local',
  'scroll',
  'cover',
  'contain',
  'auto',
  'center',
  'top',
  'bottom',
  'left',
  'right',
  'repeat',
  'no-repeat',
  'repeat-x',
  'repeat-y',
  'clip-border',
  'clip-padding',
  'clip-content',
  'clip-text',
]);
const BORDER_KEYWORDS = new Set([
  '0',
  '2',
  '4',
  '8',
  'solid',
  'dashed',
  'dotted',
  'double',
  'hidden',
  'none',
  'collapse',
  'separate',
]);
const SIZE_KEYWORDS = new Set([
  'auto',
  'full',
  'screen',
  'fit',
  'min',
  'max',
  'px',
  'dvh',
  'svh',
  'lvh',
  'dvw',
  'svw',
  'lvw',
  'prose',
]);
const COLOR_PREFIXES = [
  'ring-offset',
  'decoration',
  'outline',
  'divide',
  'accent',
  'caret',
  'stroke',
  'fill',
  'ring',
  'bg',
  'text',
  'border',
];
const BORDER_SIDES = ['x', 'y', 't', 'r', 'b', 'l', 's', 'e'];
const SPACING_PREFIXES = [
  'space-x',
  'space-y',
  'gap-x',
  'gap-y',
  'min-w',
  'min-h',
  'max-w',
  'max-h',
  'scroll-m',
  'scroll-p',
  'inset-x',
  'inset-y',
  'inset',
  'size',
  'gap',
  'top',
  'right',
  'bottom',
  'left',
  'start',
  'end',
  'px',
  'py',
  'pt',
  'pr',
  'pb',
  'pl',
  'ps',
  'pe',
  'p',
  'mx',
  'my',
  'mt',
  'mr',
  'mb',
  'ml',
  'ms',
  'me',
  'm',
  'w',
  'h',
  'translate-x',
  'translate-y',
  'basis',
];
const FRACTION = /^\d+\/\d+$/;
const RADIUS_SIDES = ['tl', 'tr', 'br', 'bl', 'ss', 'se', 'es', 'ee', 't', 'r', 'b', 'l', 's', 'e'];

/** Returns a reason string when `cls` uses a non-token value, else null. */
export function checkClass(cls, tokens) {
  let base = cls.split(':').pop().replace(/^!/, '').replace(/!$/, '');
  if (base.startsWith('-')) base = base.slice(1);
  const fraction = /-\d+\/\d+$/.test(base); // w-1/2, top-1/2: a size, not an opacity
  if (!fraction) base = base.replace(/\/\d+$/, ''); // opacity modifier (bg-primary/10)
  if (base.includes('[') || base.includes('(')) return null; // arbitrary values: no-arbitrary-values

  // Radius
  if (base === 'rounded') return null;
  if (base.startsWith('rounded-')) {
    let v = base.slice('rounded-'.length);
    const side = RADIUS_SIDES.find((s) => v === s || v.startsWith(`${s}-`));
    if (side) v = v === side ? '' : v.slice(side.length + 1);
    if (v === '' || v === 'none' || tokens.radius.has(v)) return null;
    return `radius "${v}" is not a token`;
  }

  // Letter-spacing and line height come from the type tokens (text-*), so any
  // tracking-* / leading-* class must be a declared token (none today).
  for (const [prefix, set] of [
    ['tracking', tokens.tracking],
    ['leading', tokens.leading],
  ]) {
    if (base.startsWith(`${prefix}-`)) {
      const v = base.slice(prefix.length + 1);
      return set.has(v) ? null : `${prefix} "${v}" is not a token (use the type style's own)`;
    }
  }

  // Colours (and the text/bg/border keywords that share those prefixes)
  for (const prefix of COLOR_PREFIXES) {
    if (base === prefix) return null;
    if (!base.startsWith(`${prefix}-`)) continue;
    let v = base.slice(prefix.length + 1);
    if (prefix === 'text' && (TEXT_KEYWORDS.has(v) || tokens.text.has(v))) return null;
    if (
      prefix === 'bg' &&
      (BG_KEYWORDS.has(v) || v.startsWith('linear-') || v.startsWith('origin-'))
    )
      return null;
    if (prefix === 'border') {
      const side = BORDER_SIDES.find((s) => v === s || v.startsWith(`${s}-`));
      if (side) v = v === side ? '' : v.slice(side.length + 1);
      if (v === '' || BORDER_KEYWORDS.has(v)) return null;
    }
    if (
      prefix === 'divide' &&
      (/^[xy](-reverse)?$/.test(v) || /^[xy]-\d+$/.test(v) || BORDER_KEYWORDS.has(v))
    )
      return null;
    if (
      (prefix === 'ring' || prefix === 'outline' || prefix === 'ring-offset') &&
      /^(\d+|inset|none|dashed|dotted|double|solid|hidden)$/.test(v)
    )
      return null;
    if (prefix === 'outline' && /^offset-\d+$/.test(v)) return null;
    if (
      prefix === 'decoration' &&
      /^(\d+|solid|double|dotted|dashed|wavy|auto|from-font|clone|slice)$/.test(v)
    )
      return null;
    if (prefix === 'stroke' && /^\d+$/.test(v)) return null;
    if (v === 'current' || v === 'inherit' || v === 'transparent' || tokens.colors.has(v))
      return null;
    return `colour "${v}" is not a token (${prefix}-)`;
  }

  // Spacing and sizes
  for (const prefix of SPACING_PREFIXES) {
    if (!base.startsWith(`${prefix}-`)) continue;
    const v = base.slice(prefix.length + 1);
    if (prefix === 'space-x' || prefix === 'space-y') if (v === 'reverse') return null;
    // No bare `-0`: the default spacing scale is reset, so `min-w-0` would
    // compile to nothing. Use the `none` token (`min-w-none`).
    if (fraction || SIZE_KEYWORDS.has(v) || FRACTION.test(v) || tokens.spacing.has(v)) return null;
    if (v === '0')
      return `spacing "0" compiles to nothing here; use the "none" token (${prefix}-none)`;
    return `spacing/size "${v}" is not a token (${prefix}-)`;
  }
  return null;
}

const CLASS_FUNCTIONS = new Set(['cn', 'cva', 'clsx', 'twMerge']);

/** @type {import('eslint').Rule.RuleModule} */
const rule = {
  meta: {
    type: 'problem',
    docs: {
      description:
        'Disallow Tailwind colour, spacing, size and radius classes that are not design tokens',
    },
    schema: [],
    messages: { unknown: 'Class "{{cls}}": {{reason}}. Use a token from styles/tokens.ts.' },
  },
  create(context) {
    const tokens = loadTokens();
    function checkText(node, text) {
      for (const cls of text.split(/\s+/).filter(Boolean)) {
        const reason = checkClass(cls, tokens);
        if (reason) context.report({ node, messageId: 'unknown', data: { cls, reason } });
      }
    }
    function walk(node) {
      if (!node) return;
      switch (node.type) {
        case 'Literal':
          if (typeof node.value === 'string') checkText(node, node.value);
          break;
        case 'TemplateLiteral':
          node.quasis.forEach((q) => checkText(q, q.value.cooked ?? q.value.raw));
          node.expressions.forEach(walk);
          break;
        case 'JSXExpressionContainer':
          walk(node.expression);
          break;
        case 'ConditionalExpression':
          walk(node.consequent);
          walk(node.alternate);
          break;
        case 'LogicalExpression':
        case 'BinaryExpression':
          walk(node.left);
          walk(node.right);
          break;
        case 'ArrayExpression':
          node.elements.forEach(walk);
          break;
        case 'ObjectExpression':
          node.properties.forEach((p) => p.type === 'Property' && walk(p.value));
          break;
        default:
          break;
      }
    }
    return {
      JSXAttribute(node) {
        if (node.name && node.name.name === 'className') walk(node.value);
      },
      CallExpression(node) {
        if (node.callee.type === 'Identifier' && CLASS_FUNCTIONS.has(node.callee.name))
          node.arguments.forEach(walk);
      },
    };
  },
};

export default rule;
