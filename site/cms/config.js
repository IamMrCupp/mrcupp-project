// What the editor at /admin/ can edit. The fields have to match src/content.config.ts;
// test/cms.test.mjs fails if a post or page uses one that's missing here.
import groups from '../src/data/project-groups.json' with { type: 'json' };
import { embedButtons } from './embeds.js';

const optional = { required: false };

const shared = {
  title: { name: 'title', label: 'Title', widget: 'string' },
  subtitle: { name: 'subtitle', label: 'Subtitle', widget: 'string', ...optional },
  date: { name: 'date', label: 'Date', widget: 'datetime', input_timezone: 'America/Los_Angeles' },
  image: { name: 'image', label: 'Share picture', widget: 'image', ...optional, hint: 'Shown when someone shares the link.' },
  tags: { name: 'tags', label: 'Tags', widget: 'list', ...optional },
  body: {
    name: 'body',
    label: 'Text',
    widget: 'richtext',
    // Markdown first: the rich text view rewrites lists, rules and code blocks when it saves.
    modes: ['raw', 'rich_text'],
    editor_components: ['image', 'code-block', ...embedButtons.map(({ id }) => id)],
  },
};

const project = {
  name: 'project',
  label: 'Project',
  widget: 'object',
  ...optional,
  collapsed: true,
  hint: 'Lists this page on the Projects page.',
  fields: [
    { name: 'group', label: 'Group', widget: 'select', options: groups.map(({ id, title }) => ({ value: id, label: title })) },
    { name: 'order', label: 'Position in the group', widget: 'number', value_type: 'float' },
    { name: 'summary', label: 'Summary', widget: 'text' },
    { name: 'status', label: 'Status', widget: 'string', ...optional, maxlength: 24, hint: 'Like "Public beta". Only what the page itself says.' },
    { name: 'featured', label: 'Position on the homepage', widget: 'number', value_type: 'int', ...optional, hint: 'Empty keeps it off the homepage.' },
    { name: 'menu', label: 'Show in the Projects menu', widget: 'boolean', ...optional },
  ],
};

/** Matches the commit types release-please puts in the changelog. */
const commits = (scope) => ({
  create: `content(${scope}): add {{slug}}`,
  update: `content(${scope}): update {{slug}}`,
  delete: `content(${scope}): remove {{slug}}`,
});

export const config = {
  load_config_file: false,
  app_title: 'mrcupp.com editor',
  site_url: 'https://mrcupp.com',
  backend: {
    name: 'github',
    repo: 'IamMrCupp/mrcupp-project',
    branch: 'master',
    // There's no login server, so a GitHub token is the only way in.
    auth_methods: ['token'],
    signoff_commits: true,
    commit_messages: {
      uploadMedia: 'content(img): add {{path}}',
      updateMedia: 'content(img): update {{path}}',
      deleteMedia: 'content(img): remove {{path}}',
    },
  },
  // Every save goes to a pull request. Publishing merges it, and that puts it on the site.
  publish_mode: {
    type: 'editorial_workflow',
    // One person edits this, so there's no "in review" step.
    stages: ['draft', 'pending_publish'],
    // An empty title would fail the pull request's checks.
    allow_incomplete_drafts: false,
  },
  media_folder: 'site/public/img',
  public_folder: '/img',
  output: { omit_empty_optional_fields: true, yaml: { quote: 'double' } },
  slug: { encoding: 'ascii', clean_accents: true, timezone: 'local' },
  collections: [
    {
      name: 'post',
      label: 'Posts',
      label_singular: 'Post',
      folder: 'site/src/content/post',
      slug: '{{year}}-{{month}}-{{day}}-{{slug}}',
      preview_path: 'post/{{slug}}/',
      create: true,
      sortable_fields: { fields: ['date', 'title'], default: { field: 'date', direction: 'descending' } },
      commit_messages: commits('post'),
      fields: [shared.title, shared.subtitle, { ...shared.date, default: '{{now}}' }, shared.image, shared.tags, shared.body],
    },
    {
      name: 'page',
      label: 'Pages',
      label_singular: 'Page',
      folder: 'site/src/content/page',
      slug: '{{slug}}',
      preview_path: 'page/{{slug}}/',
      create: true,
      sortable_fields: { fields: ['title'] },
      commit_messages: commits('page'),
      fields: [shared.title, shared.subtitle, { ...shared.date, ...optional }, shared.image, shared.tags, project, shared.body],
    },
  ],
};
