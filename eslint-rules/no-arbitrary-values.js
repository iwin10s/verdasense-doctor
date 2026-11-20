/**
 * Blocks Tailwind arbitrary values (`text-[13px]`, `bg-[#64748B]`,
 * `[mask-type:luminance]`) and inline `style` props, so every colour, size and
 * radius comes from the tokens (architecture §2.5).
 *
 * Checked: the `className` JSX attribute, and string arguments of cn(), cva(),
 * clsx() and twMerge() (including cva variant objects). Elsewhere, brackets in
 * strings are ordinary text and are left alone.
 */

const ARBITRARY = /(^|[\s:])(?:[a-z0-9-]+-\[[^\]\s]+\]|\[[a-z-]+:[^\]\s]+\])/i;
const CLASS_FUNCTIONS = new Set(['cn', 'cva', 'clsx', 'twMerge']);

/** @type {import('eslint').Rule.RuleModule} */
const rule = {
  meta: {
    type: 'problem',
    docs: { description: 'Disallow Tailwind arbitrary values and inline style props' },
    schema: [],
    messages: {
      arbitrary: 'Arbitrary Tailwind value "{{match}}": use a design token (styles/tokens.ts).',
      style: 'Inline style props are not allowed: use token classes (architecture §2.5).',
    },
  },
  create(context) {
    function checkText(node, text) {
      const m = ARBITRARY.exec(text);
      if (m) context.report({ node, messageId: 'arbitrary', data: { match: m[0].trim() } });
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
          node.properties.forEach((p) => {
            if (p.type === 'Property') {
              walk(p.value);
              if (p.key.type === 'Literal') walk(p.key);
            }
          });
          break;
        case 'CallExpression':
          node.arguments.forEach(walk);
          break;
        default:
          break;
      }
    }

    return {
      JSXAttribute(node) {
        const name = node.name && node.name.name;
        if (name === 'className') walk(node.value);
        if (name === 'style') context.report({ node, messageId: 'style' });
      },
      CallExpression(node) {
        if (node.callee.type === 'Identifier' && CLASS_FUNCTIONS.has(node.callee.name)) {
          node.arguments.forEach(walk);
        }
      },
    };
  },
};

export default rule;
