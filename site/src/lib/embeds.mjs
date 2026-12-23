import { visit } from 'unist-util-visit';
import { affiliate } from '../data/affiliate.mjs';

const el = (tagName, properties, ...children) => ({
  type: 'element',
  tagName,
  properties,
  children: children.map((child) => (typeof child === 'string' ? { type: 'text', value: child } : child)),
});

export const amazonUrl = (asin, tag = affiliate.amazonTag) =>
  `https://www.amazon.com/dp/${asin}${tag ? `?tag=${tag}` : ''}`;

export const aliUrl = (item, key = affiliate.aliKey) => {
  const url = `https://www.aliexpress.com/item/${item}.html`;
  return key
    ? `https://s.click.aliexpress.com/deep_link.htm?aff_short_key=${key}&dl_target_url=${encodeURIComponent(url)}`
    : url;
};

const product = (href) => el('a', { href, target: '_blank', rel: 'noopener sponsored' });

const NUMBER = /^\d+$/;
const FLAG = /^true$/;
const TEXT = /\S/;

// Each embed: the form it takes, the attributes it accepts, and what it becomes.
//   text  :amzn[Label]{asin="..."}   inside a sentence; the label becomes the link text
//   leaf  ::soundcloud{track="..."}  on its own line
const EMBEDS = {
  amzn: {
    form: 'textDirective',
    required: { asin: /^[A-Z0-9]{10}$/ },
    render: ({ asin }) => product(amazonUrl(asin)),
  },
  ali: {
    form: 'textDirective',
    required: { item: NUMBER },
    render: ({ item }) => product(aliUrl(item)),
  },
  soundcloud: {
    form: 'leafDirective',
    oneOf: { playlist: NUMBER, track: NUMBER },
    render: ({ playlist, track }) => el('div', { className: ['embed', 'soundcloud-player'] },
      el('iframe', {
        title: playlist ? 'SoundCloud playlist' : 'SoundCloud track',
        width: '100%',
        height: playlist ? 450 : 166,
        allow: 'autoplay',
        loading: 'lazy',
        src: `https://w.soundcloud.com/player/?url=https%3A//api.soundcloud.com/${playlist ? 'playlists' : 'tracks'}/${playlist ?? track}`
          + '&color=%23c9622e&auto_play=false&hide_related=false&show_comments=true&show_user=true&show_reposts=false&show_teaser=true',
      })),
  },
  instagram: {
    form: 'leafDirective',
    required: { id: /^[\w-]+$/ },
    optional: { caption: TEXT, embed: FLAG },
    render: ({ id, caption = 'View this post on Instagram', embed }, { first }) => {
      const url = `https://www.instagram.com/p/${id}/`;
      if (!embed) {
        return el('a', { className: ['embed', 'instagram-card'], href: url, target: '_blank', rel: 'noopener' },
          el('span', { className: ['instagram-card-label'] }, 'Instagram'), ' ',
          el('span', { className: ['instagram-card-text'] }, caption), ' ',
          el('span', { className: ['instagram-card-cta'] }, 'Open →'));
      }
      // Loads Meta's script. It swaps the blockquote for the post; the link is there if it's blocked.
      return el('div', { className: ['embed', 'instagram-post'] },
        el('blockquote', { className: ['instagram-media'], 'data-instgrm-permalink': url, 'data-instgrm-version': '14' },
          el('a', { href: url, target: '_blank', rel: 'noopener' }, caption)),
        ...(first('instagram-script') ? [el('script', { async: true, src: 'https://www.instagram.com/embed.js' })] : []));
    },
  },
  cta: {
    form: 'leafDirective',
    required: { href: /^(https:\/\/|mailto:|\/)/, label: TEXT },
    optional: { outline: FLAG },
    render: ({ href, label, outline }) => el('a', { className: outline ? ['btn'] : ['btn', 'btn-solid'], href }, label),
  },
  figure: {
    form: 'leafDirective',
    required: { src: /^\//, alt: TEXT },
    optional: { class: TEXT, caption: TEXT },
    render: ({ src, alt, class: className, caption }) => el('figure', className ? { className: className.split(/\s+/) } : {},
      el('img', { src, alt }),
      ...(caption ? [el('figcaption', {}, caption)] : [])),
  },
};

/** Says what's wrong with an embed's attributes, or returns nothing if they're fine. */
function problem({ required = {}, optional = {}, oneOf = {} }, attributes) {
  const allowed = { ...required, ...optional, ...oneOf };
  for (const [name, value] of Object.entries(attributes)) {
    if (!(name in allowed)) return `doesn't take "${name}"`;
    if (!allowed[name].test(value)) return `has a bad ${name}: "${value}"`;
  }
  for (const name of Object.keys(required)) if (!(name in attributes)) return `needs ${name}`;
  const choices = Object.keys(oneOf);
  if (choices.length && choices.filter((name) => name in attributes).length !== 1) {
    return `needs either ${choices.join(' or ')}`;
  }
}

export default function embeds() {
  return (tree, file) => {
    const source = String(file.value);
    const seen = new Set();
    const first = (key) => !seen.has(key) && Boolean(seen.add(key));

    visit(tree, ['textDirective', 'leafDirective', 'containerDirective'], (node, index, parent) => {
      const embed = Object.hasOwn(EMBEDS, node.name) ? EMBEDS[node.name] : undefined;

      // ":92" in "8:92" parses as a directive. Put ordinary text back the way it was written.
      if (node.type === 'textDirective' && !embed) {
        const { start, end } = node.position;
        parent.children[index] = { type: 'text', value: source.slice(start.offset, end.offset) };
        return;
      }

      // "::name" on its own line is never prose, so this is a typo. Don't publish it as text.
      if (embed?.form !== node.type) file.fail(`Unknown embed "${node.name}", or the wrong number of colons`, node);

      const attributes = node.attributes ?? {};
      const wrong = problem(embed, attributes);
      if (wrong) file.fail(`${node.name} ${wrong}`, node);
      if (embed.form === 'textDirective' && !node.children.length) file.fail(`${node.name} needs a [label]`, node);

      const { tagName, properties, children } = embed.render(attributes, { first });
      node.data = { hName: tagName, hProperties: properties };
      // Text embeds keep their own children: that's the label.
      if (embed.form === 'leafDirective') node.data.hChildren = children;
    });
  };
}
