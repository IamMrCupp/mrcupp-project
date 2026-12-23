import assert from 'node:assert/strict';
import { test } from 'node:test';
import { curly, formatDate, openingHtml, plainText, readingTime, tagSlug, tagTitle, truncate } from '../src/lib/format.mjs';

test('shows the day the post was written on, wherever the build runs', () => {
  assert.equal(formatDate(new Date('2026-09-14')), '2026 · Sep 14');
  assert.equal(formatDate(new Date('2026-09-09T00:30:00-07:00')), '2026 · Sep 09');
  assert.equal(formatDate(new Date('2026-12-20T23:30:00-08:00'), 'long'), '2026 · December 20');
});

test('tags', () => {
  assert.equal(tagSlug('EMP Radio'), 'emp-radio');
  assert.equal(tagTitle('self-hosted site update'), 'Self-Hosted Site Update');
});

test('plain text', () => {
  assert.equal(plainText('<p>R&amp;D <b>18&quot;</b></p>\n<p>it&#x27;s</p>'), 'R&D 18" it\'s');
  assert.equal(readingTime(`<p>${'word '.repeat(214)}</p>`), 2);
  assert.equal(truncate('one two three', 9), 'one two …');
  assert.equal(truncate('short', 9), 'short');
});

test('the opening of an entry ends with the paragraph that passes the word count', () => {
  const html = '<h2 id="a">Two words</h2>\n<p>one two</p>\n<p>three four</p>\n<p>five</p>';
  assert.equal(openingHtml(html, 5), '<h2 id="a">Two words</h2>\n<p>one two</p>\n<p>three four</p>');
  assert.equal(openingHtml(html, 100), html);
});

test('curly quotes', () => {
  assert.equal(curly('it\'s one "I\'m live" message'), 'it’s one “I’m live” message');
});
