// Site-wide settings, the menu and the social links.
export const site = {
  title: 'IamMrCupp',
  author: 'Aaron Cupp',
  subtitle: 'Personal Website for Aaron Cupp',
  logo: '/img/iammrcupp-green-cyberpunk-game-style-800x800.png',
  license: 'CC BY-SA',
};

export interface MenuLink {
  name: string;
  href: string;
}
export interface MenuGroup {
  name: string;
  children: MenuLink[];
}

export const menu: (MenuLink | MenuGroup)[] = [
  { name: 'About', href: '/page/about/' },
  {
    name: 'Music & VJing',
    children: [
      { name: 'Visuals and VJing', href: '/page/visuals/' },
      { name: 'Music & DJing', href: '/page/music/' },
    ],
  },
  { name: 'Resume/CV', href: '/page/resume/' },
  { name: 'Blog', href: '/post/' },
  {
    name: 'Electronics',
    children: [
      { name: 'Overview', href: '/page/electronics/' },
      { name: 'Repair Services', href: '/page/electronics-repair/' },
      { name: 'The Bench', href: '/page/electronics-bench/' },
      { name: 'Streaming', href: '/page/electronics-streaming/' },
      { name: 'YOLO Electronics Repair ↗', href: 'https://yolorepair.com/' },
    ],
  },
  {
    // Projects marked `menu: true` are added to this one.
    name: 'Projects',
    children: [{ name: 'Overview', href: '/page/projects/' }],
  },
  { name: 'Tags', href: '/tags/' },
];

export const social: MenuLink[] = [
  { name: 'GitHub', href: 'https://github.com/iammrcupp' },
  { name: 'LinkedIn', href: 'https://linkedin.com/in/mrcupp' },
  { name: 'Instagram', href: 'https://instagram.com/iammrcupp' },
  { name: 'SoundCloud', href: 'https://soundcloud.com/mrcupp' },
  { name: 'Twitch', href: 'https://www.twitch.tv/iammrcupp' },
  { name: 'YouTube', href: 'https://www.youtube.com/@IamMrCupp' },
  { name: 'Patreon', href: 'https://www.patreon.com/cw/IamMrCupp' },
];

/** Where the bench streams. */
export const watch = social.filter(({ name }) => name === 'Twitch' || name === 'YouTube');

export const support: MenuLink[] = [
  { name: 'Patreon', href: 'https://www.patreon.com/cw/IamMrCupp' },
  { name: 'Ko-fi', href: 'https://ko-fi.com/IamMrCupp' },
  { name: 'Buy Me a Coffee', href: 'https://buymeacoffee.com/IamMrCupp' },
];
