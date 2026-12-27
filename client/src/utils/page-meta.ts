import { useEffect } from "react";

const SITE = "https://tf.n3d.site";

const link = () => {
  const found = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (found) return found;
  const el = document.createElement("link");
  el.rel = "canonical";
  document.head.append(el);
  return el;
};

/**
 * The page's tab title and canonical address. Every route is served the same
 * index.html, so these can't live there. A null path keeps the page out of
 * search results.
 */
export function usePageMeta(title: string, path: string | null): void {
  useEffect(() => {
    document.title = title;
    if (path !== null) {
      link().href = SITE + path;
      return;
    }
    const robots = document.createElement("meta");
    robots.name = "robots";
    robots.content = "noindex";
    document.head.append(robots);
    return () => robots.remove();
  }, [title, path]);
}
