import assert from 'node:assert/strict';
import { test } from 'node:test';
import { convert } from '../scripts/convert.mjs';

const page = (body, extra = '') => `---\ntitle: T\n${extra}---\n${body}`;

for (const [name, hugo, expected] of [
  ['amzn', '- **{{< amzn B07RNL7YT9 "YIHUA 948-II" >}}** iron', '- **:amzn[YIHUA 948-II]{asin="B07RNL7YT9"}** iron'],
  ['ali', '{{< ali 100500 "Nozzles" >}}', ':ali[Nozzles]{item="100500"}'],
  ['soundcloud playlist', '{{< soundcloud 1342914016 >}}', '::soundcloud{playlist="1342914016"}'],
  ['soundcloud track', '{{< soundcloud-track 2397087048 >}}', '::soundcloud{track="2397087048"}'],
  ['instagram', '{{< instagram/post id="Dd" caption="SDJA — BBQ" >}}', '::instagram{id="Dd" caption="SDJA — BBQ"}'],
  ['cta', '{{< cta href="mailto:a@example.com?subject=A%20B&body=C" label="Go" >}}', '::cta{href="mailto:a@example.com?subject=A%20B&body=C" label="Go"}'],
  ['highlight', '{{< highlight html >}}\n<b>\n{{</ highlight >}}', '```html\n<b>\n```'],
  ['a shortcode shown as an example', '{{</* soundcloud 1 */>}}', '{{< soundcloud 1 >}}'],
]) {
  test(`converts ${name}`, () => assert.equal(convert(page(hugo)), page(expected)));
}

test('drops front matter the site never shows', () => {
  assert.equal(convert(page('x', 'comments: false\nbigimg: [{src: "/a.png"}]\n')), page('x'));
});

test('stops on a shortcode it does not know', () => {
  assert.throws(() => convert(page('{{< youtube abc >}}'), 'post/x.md'), /post\/x\.md.*youtube/);
  assert.throws(() => convert(page('{{< amzn B07RNL7YT9 >}}')), /amzn/);
});

test('stops on a file with no front matter', () => {
  assert.throws(() => convert('# Hello'), /no front matter/);
});
