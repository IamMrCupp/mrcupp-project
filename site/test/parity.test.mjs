import assert from 'node:assert/strict';
import { test } from 'node:test';
import { compare, read } from '../scripts/parity.mjs';

const page = (body, title = 'T') => read(`<h1 class="page-title">${title}</h1><article>${body}</article>`);
const good = '<h2 id="a">A</h2><p>One <a href="/page/x/">two</a> <img src="/i.png" alt="i"></p><pre><code>x <b>y</b></code></pre>'
  + '<iframe height="166" src="https://w.example/1"></iframe><a class="btn" href="/go/">Go</a>'
  + '<blockquote class="instagram-media" data-instgrm-permalink="https://ig.example/p/1/"></blockquote>';

test('ignores code markup, whitespace, curly quotes, the site address and extra embed attributes', () => {
  const same = good.replace('</h2>', '</h2> \n').replace('/page/x/', 'https://mrcupp.com/page/x/').replace('<b>y</b>', 'y')
    .replace('<iframe', '<iframe title="Player" loading="lazy"').replace('></blockquote>', '><a href="#">fallback</a></blockquote>');
  assert.deepEqual(compare(page(good), page(same)), []);
  assert.deepEqual(compare(page('18"'), page('18”')), []);
});

for (const [what, from, to] of [
  ['text', 'One', 'Won'], ['text', 'x <b>y', 'x <b>z'], ['anchors', 'id="a"', 'id="b"'],
  ['links', '/page/x/', '/page/y/'], ['images', '/i.png', '/j.png'], ['images', 'alt="i"', 'alt="j"'],
  ['embeds', 'w.example/1', 'w.example/2'], ['embeds', 'height="166"', 'height="450"'],
  ['embeds', 'class="btn"', 'class="btn btn-solid"'], ['embeds', '/p/1/', '/p/2/'],
]) {
  test(`notices a change: ${from} → ${to}`, () => {
    const problems = compare(page(good), page(good.replace(from, to)));
    assert.equal(problems.length, 1);
    assert.match(problems[0], new RegExp(`^${what} differs`));
  });
}

test('notices a changed title', () => {
  assert.match(compare(page(good), page(good, 'U'))[0], /^title differs/);
});
