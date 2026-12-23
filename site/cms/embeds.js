// The editor's buttons for the embeds in src/lib/embeds.mjs. test/cms.test.mjs checks that
// what they write is what the site accepts.

// "}" is allowed inside quotes.
const ATTRIBUTES = String.raw`\{(?<attributes>(?:[^"}\n]|"[^"\n]*")*)\}`;
const VALUE = /([\w-]+)="([^"\n]*)"/g;

const decode = (value) => value.replaceAll('&quot;', '"').replaceAll('&amp;', '&');
// An "&" only needs escaping where Markdown would read it as a character code, like "&copy;".
const encode = (value) => String(value).trim().replace(/\s*\n\s*/g, ' ')
  .replace(/&(?=#?\w+;)/g, '&amp;').replaceAll('"', '&quot;');

const read = (text) => Object.fromEntries([...text.matchAll(VALUE)].map(([, name, value]) =>
  [name, value === 'true' ? true : decode(value)]));
// Empty boxes and unticked checkboxes are left out.
const write = (names, values) => names
  .filter((name) => values[name])
  .map((name) => `${name}="${encode(values[name])}"`)
  .join(' ');

/** An embed on a line of its own: ::name{attribute="value"} */
const block = ({ id, label, icon, fields, summary }) => ({
  id, label, icon, fields, summary,
  pattern: new RegExp(`^::${id}${ATTRIBUTES}$`, 'm'),
  fromBlock: (match) => read(match.groups.attributes),
  toBlock: (values) => `::${id}{${write(fields.map(({ name }) => name), values)}}`,
});

/** A product link inside a sentence: :name[label]{attribute="value"} */
const product = ({ id, label, code }) => ({
  id, label,
  icon: 'shopping_cart',
  mode: 'dialog',
  summary: '{{text}}',
  fields: [{ name: 'text', label: 'Link text', widget: 'string' }, code],
  pattern: new RegExp(String.raw`:${id}\[(?<text>[^\]\n]*)\]${ATTRIBUTES}`),
  fromBlock: (match) => ({ text: match.groups.text, ...read(match.groups.attributes) }),
  toBlock: (values) => `:${id}[${values.text ?? ''}]{${write([code.name], values)}}`,
  onInsert: ({ selectedText }) => ({ text: selectedText.replace(/\s*\n\s*/g, ' ') }),
});

const optional = { required: false };
const DIGITS = [/^\d+$/.source, 'Numbers only'];

export const embedButtons = [
  product({
    id: 'amzn',
    label: 'Amazon link',
    code: { name: 'asin', label: 'ASIN', widget: 'string', hint: 'The 10 characters after /dp/ in the address. Your affiliate tag is added for you.', pattern: ['^[A-Z0-9]{10}$', '10 capital letters and numbers'] },
  }),
  product({
    id: 'ali',
    label: 'AliExpress link',
    code: { name: 'item', label: 'Item number', widget: 'string', hint: 'The number after /item/ in the address. Your affiliate key is added for you.', pattern: DIGITS },
  }),
  block({
    id: 'soundcloud',
    label: 'SoundCloud player',
    icon: 'music_note',
    summary: '{{track}}{{playlist}}',
    fields: [
      { name: 'track', label: 'Track number', widget: 'string', ...optional, hint: 'Fill in a track or a playlist, not both.', pattern: DIGITS },
      { name: 'playlist', label: 'Playlist number', widget: 'string', ...optional, pattern: DIGITS },
    ],
  }),
  block({
    id: 'instagram',
    label: 'Instagram post',
    icon: 'photo_camera',
    summary: '{{caption}}',
    fields: [
      { name: 'id', label: 'Post ID', widget: 'string', hint: 'The part after /p/ in the address.', pattern: ['^[\\w-]+$', 'Letters, numbers, - and _ only'] },
      { name: 'caption', label: 'Caption', widget: 'string', ...optional },
      { name: 'embed', label: 'Show the post itself', widget: 'boolean', ...optional, hint: 'Off shows a link card, which loads nothing from Instagram.' },
    ],
  }),
  block({
    id: 'cta',
    label: 'Button',
    icon: 'smart_button',
    summary: '{{label}}',
    fields: [
      { name: 'href', label: 'Link', widget: 'string', hint: 'https://…, mailto:… or a page here, like /page/music/', pattern: ['^(https://|mailto:|/)', 'Starts with https://, mailto: or /'] },
      { name: 'label', label: 'Text', widget: 'string' },
      { name: 'outline', label: 'Outline only', widget: 'boolean', ...optional },
    ],
  }),
  block({
    id: 'figure',
    label: 'Picture with caption',
    icon: 'image',
    summary: '{{alt}}',
    fields: [
      { name: 'src', label: 'Picture', widget: 'image' },
      { name: 'alt', label: 'Description', widget: 'string', hint: "What's in the picture, for people who can't see it." },
      { name: 'caption', label: 'Caption', widget: 'string', ...optional },
      { name: 'class', label: 'Style name', widget: 'string', ...optional, hint: 'Usually empty. A class from theme.css, like project-logo.' },
    ],
  }),
];
