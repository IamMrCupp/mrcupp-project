import { getCollection } from 'astro:content';
import groups from '../data/project-groups.json';
import { menu, type MenuGroup, type MenuLink } from '../data/site';

// A project is any page with a `project` block in its front matter, plus the ones in
// projects-elsewhere.json that only have a repo. The Projects page, the Projects menu
// and the homepage all read this list.
export async function getProjects() {
  const pages = (await getCollection('page')).flatMap(({ id, data }) =>
    data.project ? [{ ...data.project, name: data.title, href: `/page/${id}/` }] : []);
  const elsewhere = (await getCollection('elsewhere')).map(({ data }) => ({ ...data, href: data.url }));
  const rank = new Map(groups.map(({ id }, index) => [id, index]));
  return [...pages, ...elsewhere].sort((a, b) =>
    rank.get(a.group)! - rank.get(b.group)! || a.order - b.order || a.name.localeCompare(b.name));
}
export type Project = Awaited<ReturnType<typeof getProjects>>[number];

export async function getProjectGroups() {
  const projects = await getProjects();
  return groups
    .map((group) => ({ ...group, projects: projects.filter((project) => project.group === group.id) }))
    .filter((group) => group.projects.length > 0);
}

export async function getMenu(): Promise<(MenuLink | MenuGroup)[]> {
  const shortlist = (await getProjects()).filter((project) => project.menu).map(({ name, href }) => ({ name, href }));
  return menu.map((item) =>
    'children' in item && item.name === 'Projects' ? { ...item, children: [...item.children, ...shortlist] } : item);
}
