// Follows every internal link, image and #anchor in dist/. Outside links are skipped:
// someone else's site being down shouldn't fail a PR.
import { LinkChecker } from 'linkinator';

const checker = new LinkChecker();
const { links } = await checker.check({
  path: 'dist',
  recurse: true,
  checkCss: true,
  checkFragments: true,
  linksToSkip: async (url) => !['localhost', '127.0.0.1', '[::1]'].includes(new URL(url).hostname),
});

const checked = links.filter((link) => link.state !== 'SKIPPED');
const broken = links.filter((link) => link.state === 'BROKEN');
for (const { url, parent, status } of broken) console.error(`✗ ${url} (${status}), linked from ${parent}`);
console.log(`${checked.length} internal links checked, ${broken.length} broken`);

// A crawl that finds next to nothing is a broken check, not a clean site.
if (checked.length < 100) console.error('✗ That is too few links. Is dist/ built?');
process.exitCode = broken.length || checked.length < 100 ? 1 : 0;
