import assert from 'node:assert/strict';
import { test } from 'node:test';
import remarkDirective from 'remark-directive';
import remarkParse from 'remark-parse';
import { unified } from 'unified';
import embeds from '../src/lib/embeds.mjs';

const processor = unified().use(remarkParse).use(remarkDirective).use(embeds);
const run = (markdown) => processor.runSync(processor.parse(markdown), { value: markdown, fail: (m) => { throw new Error(m); } });

test('marks embeds', () => {
  const [inline] = run(':amzn[Iron]{asin="B0"}').children[0].children;
  assert.deepEqual(inline.data.hProperties, { 'data-embed': 'amzn' });
  assert.equal(run('::soundcloud{track="1"}').children[0].data.hName, 'div');
});

test('leaves ordinary colons alone', () => {
  const text = run('Doors at 8:92, ratio a:b[c] done').children[0].children.map((n) => n.value).join('');
  assert.equal(text, 'Doors at 8:92, ratio a:b[c] done');
});

test('fails on a misspelled embed or the wrong number of colons', () => {
  assert.throws(() => run('::soundclod{track="1"}'), /soundclod/);
  assert.throws(() => run(':soundcloud{track="1"}'), /soundcloud/);
  assert.throws(() => run('::amzn[Iron]{asin="B0"}'), /amzn/);
});
