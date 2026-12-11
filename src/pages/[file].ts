import { getEntry } from 'astro:content';
import type { APIRoute, GetStaticPaths } from 'astro';

// Builds dist/_redirects, which Workers static assets turns into real HTTP redirects:
// /links/<name> goes to every link in links.yaml that points to another site.
// The route is dynamic only because Astro skips page files whose name starts with "_".
export const getStaticPaths: GetStaticPaths = () => [{ params: { file: '_redirects' } }];

// The label in lowercase ASCII, with hyphens between words: "Ćao, Đorđe!" -> "cao-djordje".
const slug = (label: string) =>
  label
    .toLowerCase()
    .replaceAll('đ', 'dj') // has no decomposed form, unlike č, ć, š and ž
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

export const GET: APIRoute = async () => {
  const links = (await getEntry('links', 'links'))!.data.links;
  const redirects = new Map<string, string>();

  for (const { label, href } of links) {
    if (!/^(https?:)?\/\//i.test(href)) continue; // pages on this site, mailto:
    // Cloudflare skips a rule with any other destination, with only a warning.
    if (!/^https:\/\//i.test(href)) throw new Error(`links.yaml: "${label}" must use https://, got ${href}`);

    const name = slug(label);
    if (!name) throw new Error(`links.yaml: "${label}" needs a letter a-z or a digit to make /links/<name>`);
    if (redirects.has(name)) throw new Error(`links.yaml: "${label}" repeats the address /links/${name}`);
    // Percent-encodes spaces, which would otherwise split the rule.
    redirects.set(name, new URL(href).href);
  }

  const rules = [...redirects].flatMap(([name, href]) => [`/links/${name} ${href} 302`, `/links/${name}/ ${href} 302`]);

  return new Response(`${rules.join('\n')}\n`);
};
