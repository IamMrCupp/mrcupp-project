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
    // A shortlist, not an index. The Projects page carries all of them.
    name: 'Projects',
    children: [
      { name: 'Overview', href: '/page/projects/' },
      { name: 'Tech-Noid Systems', href: '/page/tech-noid-systems/' },
      { name: 'obs-radio-output', href: '/page/obs-radio-output/' },
      { name: 'Audiophore', href: '/page/audiophore/' },
      { name: 'benchhud', href: '/page/benchhud/' },
      { name: 'Castwright', href: '/page/castwright/' },
      { name: 'annoybots', href: '/page/annoybots/' },
    ],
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
