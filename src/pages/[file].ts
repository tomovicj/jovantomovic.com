import { getEntry } from 'astro:content';
import type { APIRoute, GetStaticPaths } from 'astro';

// Builds dist/_redirects, which Workers static assets turns into real HTTP redirects:
// /links/<label> goes to every link in links.yaml that points to another site.
// The route is dynamic only because Astro skips page files whose name starts with "_".
export const getStaticPaths: GetStaticPaths = () => [{ params: { file: '_redirects' } }];

export const GET: APIRoute = async () => {
  const links = (await getEntry('links', 'links'))!.data.links;

  const rules = links
    .filter((l) => /^https?:\/\//.test(l.href))
    .flatMap((l) => {
      const name = l.label.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      return [`/links/${name} ${l.href} 302`, `/links/${name}/ ${l.href} 302`];
    });

  return new Response(`${rules.join('\n')}\n`);
};
