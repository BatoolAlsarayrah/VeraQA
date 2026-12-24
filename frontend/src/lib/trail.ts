import { keepFilters, paths } from './paths';
import { onForgetSession } from './session';

// Back links return to the page you came from, with its filters: the list an item belongs to, or
// a page that opens items from anywhere (Search, Notifications, My work, Traceability, Activity log,
// Reports). Kept for the tab, so a reload on an item still goes back to the filtered list.
const KEY = 'veraqa-trail';
const KEEP = 50;

type Place = { pathname: string; search: string; key: string };
type Back = { to: string; label: string };
type Trail = { lists: Record<string, string>; from: [key: string, url: string][] };

let last: { key: string; url: string } | null = null;

function read(): Trail {
  try {
    const trail = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as Trail | null;
    return trail ?? { lists: {}, from: [] };
  } catch {
    return { lists: {}, from: [] };
  }
}

function write(trail: Trail) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(trail));
  } catch {
    // Storage can be blocked; back links then go to the list without its filters.
  }
}

onForgetSession(() => {
  last = null;
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // Storage is blocked, so there's nothing to remove.
  }
});

// Called while rendering, so the page being shown already knows where it came from. A history
// entry keeps the page it was first reached from, so browser Back and Forward don't rewrite it.
export function track({ pathname, search, key }: Place) {
  const url = `${pathname}${keepFilters(search)}`;
  const trail = read();
  let changed = trail.lists[pathname] !== keepFilters(search);
  trail.lists[pathname] = keepFilters(search);
  if (last && last.key !== key && last.url.split('?')[0] !== pathname) {
    if (!trail.from.some(([entry]) => entry === key)) {
      trail.from = [...trail.from, [key, last.url] as [string, string]].slice(-KEEP);
      changed = true;
    }
  }
  last = { key, url };
  if (changed) write(trail);
}

function hub(pathname: string) {
  if (pathname === paths.search) return 'Search';
  if (pathname === paths.notifications) return 'Notifications';
  if (/^\/projects\/[^/]+\/my-work$/.test(pathname)) return 'My work';
  if (/^\/projects\/[^/]+\/traceability$/.test(pathname)) return 'Traceability';
  if (/^\/projects\/[^/]+\/activity$/.test(pathname)) return 'Activity log';
  if (/^\/projects\/[^/]+\/reports$/.test(pathname)) return 'Reports';
  return null;
}

export function listPath(to: string) {
  return `${to}${read().lists[to] ?? ''}`;
}

export function backFor(fallback: Back, here: Place): Back {
  const from = read().from.find(([key]) => key === here.key)?.[1];
  if (from) {
    const pathname = from.split('?')[0] ?? '';
    if (pathname === fallback.to) return { ...fallback, to: from };
    const label = hub(pathname);
    if (label) return { to: from, label };
  }
  if (here.pathname.startsWith(`${fallback.to}/`) && keepFilters(here.search)) {
    return { ...fallback, to: `${fallback.to}${keepFilters(here.search)}` };
  }
  return { ...fallback, to: listPath(fallback.to) };
}
