// axe skips contrast here because the page background is a gradient, so check the palette itself.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const css = readFileSync(new URL('../src/styles/theme.css', import.meta.url), 'utf8');
const color = (name) => css.match(new RegExp(`--${name}:\\s*(#[0-9a-f]{6})`, 'i'))[1];
const luminance = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
};

for (const text of ['text', 'text-dim', 'accent', 'accent-dim', 'astro-code-token-comment']) {
  for (const background of ['bg', 'bg2', 'bg3']) {
    test(`--${text} is readable on --${background}`, () => {
      const ratio = contrast(color(text), color(background));
      assert(ratio >= 4.5, `${ratio.toFixed(2)}:1, needs 4.5:1`);
    });
  }
}
