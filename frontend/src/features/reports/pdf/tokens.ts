import tokens from '@/styles/tokens.css?raw';

// The PDF can't read CSS variables, so it takes the light theme's values straight from tokens.css.
const light = tokens.slice(0, tokens.indexOf("[data-theme='dark']"));

const values = Object.fromEntries(
  [...light.matchAll(/--([\w-]+):\s*([^;]+);/g)].map(([, name = '', value = '']) => [
    name,
    value.trim(),
  ]),
);

export function token(name: string) {
  const value = values[name];
  if (!value) throw new Error(`tokens.css has no light value for --${name}`);
  return value;
}
