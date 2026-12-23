// Post dates are written either as a plain day or with a time in Pacific.
// A plain day parses as midnight UTC, so it has to be read back in UTC.
export function formatDate(date, month = 'short') {
  const plainDay = date.getTime() % 86_400_000 === 0;
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: plainDay ? 'UTC' : 'America/Los_Angeles', year: 'numeric', month, day: '2-digit',
  }).formatToParts(date);
  const get = (type) => parts.find((part) => part.type === type).value;
  return `${get('year')} · ${get('month')} ${get('day')}`;
}

export const tagSlug = (tag) => tag.toLowerCase().trim().replace(/\s+/g, '-');

/** "self-hosted" → "Self-Hosted" */
export const tagTitle = (tag) => tag.replace(/(^|[\s-])([a-z])/g, (_, before, letter) => before + letter.toUpperCase());

export const plainText = (html) => html
  .replace(/<[^>]+>/g, '')
  .replace(/&#x([\da-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16)))
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&')
  .replace(/\s+/g, ' ').trim();

export const readingTime = (html) => Math.max(1, Math.ceil(plainText(html).split(' ').length / 213));

export function truncate(text, length) {
  if (text.length <= length) return text;
  return `${text.slice(0, text.lastIndexOf(' ', length)).trimEnd()} …`;
}

const MARKUP = /^(>|<\/?[A-Za-z]+>?|[A-Za-z]+=["'].*)$/;

/**
 * The start of an entry, up to the end of the paragraph that passes 70 words.
 * Counts the way Hugo did, headings and some markup included, so feed items don't change.
 */
export function openingHtml(html, words = 70) {
  let count = 0;
  let start = 0;
  for (const { index } of html.matchAll(/<\/p>/g)) {
    count += html.slice(start, index - 1).split(/\s+/).filter((word) => word && !MARKUP.test(word)).length;
    start = index + '</p>'.length;
    if (count >= words) return html.slice(0, start);
  }
  return html;
}

/** Curly quotes for text that doesn't go through Markdown, so it matches the text that does. */
export const curly = (text) => text.replace(/"([^"]*)"/g, '“$1”').replace(/'/g, '’');
