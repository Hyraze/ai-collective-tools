import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { DiscoverCard } from './DiscoverCard';
import { adaptTool } from './sources';
import type { DiscoverItem } from './types';
import { aiToolsEndpoint } from '@/lib/api';
import { useLocale } from '@/lib/i18n';
// @ts-ignore shared plain-JS module
import { translateCategory } from '../../../ssr/i18n.mjs';

interface Category { _id: string; name: string; slug: string; type?: string }

// /api/filters carries no tool counts, so popularity order is curated
// (same high-demand set as the footer), then alphabetical for the rest.
const POPULAR_CATEGORIES = [
  'Developer Tools', 'Image Generator', 'Video', 'Writing', 'Productivity',
  'Image Editing', 'Marketing', 'Chatbots', 'Design', 'Research',
  'Audio & Speech', 'Finance', 'Education', 'Social Media', 'SEO',
  'Music', 'Business', 'Data & BI',
];
const byPopularity = (a: Category, b: Category) => {
  const rank = (c: Category) => { const i = POPULAR_CATEGORIES.indexOf(c.name); return i === -1 ? POPULAR_CATEGORIES.length : i; };
  return rank(a) - rank(b) || a.name.localeCompare(b.name);
};

function SectionShell({ title, href, children }: { title: string; href: string; children: React.ReactNode }) {
  const { t } = useLocale();
  return (
    <section aria-label={title} className="min-w-0">
      <div className="mb-3 flex items-end justify-between gap-3">
        <h2 className="text-xl font-black tracking-tight text-zinc-950 dark:text-zinc-50">{title}</h2>
        <Link to={href} className="inline-flex shrink-0 items-center gap-1 text-sm font-bold text-amber-800 hover:text-amber-900 dark:text-amber-300">
          {t('seeAll')} <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
        </Link>
      </div>
      <div className="overflow-hidden rounded-xl border border-black/10 bg-white dark:border-white/10 dark:bg-[#14120e]">{children}</div>
    </section>
  );
}

function Rows({ items }: { items: DiscoverItem[] }) {
  const { t } = useLocale();
  if (!items.length) return <div role="status" aria-label={t('loading')}>{Array.from({length:5}).map((_,i)=><div key={i} aria-hidden="true" className="h-[76px] border-b border-black/5 bg-black/[0.03] last:border-b-0 dark:border-white/5 dark:bg-white/[0.04]" />)}</div>;
  return (
    <>
      {items.slice(0, 5).map((item, index) => (
        <DiscoverCard key={`${item.type}-${item.id}`} item={item} rank={index + 1} showType />
      ))}
    </>
  );
}

/** Below-feed discovery: categories + free tools, fetched near viewport (no loading text). */
export function DiscoverSections() {
  const { locale, t } = useLocale();
  const [categories, setCategories] = useState<Category[]>([]);
  const [free, setFree] = useState<DiscoverItem[]>([]);
  const rootRef = useRef<HTMLDivElement>(null);
  const [nearViewport, setNearViewport] = useState(typeof IntersectionObserver === 'undefined');
  // Below the fold: don't fetch filters/free until the visitor scrolls near.
  useEffect(() => {
    if (nearViewport || !rootRef.current) return;
    const observer = new IntersectionObserver(
      (entries) => { if (entries.some((e) => e.isIntersecting)) setNearViewport(true); },
      { rootMargin: '1000px 0px' },
    );
    observer.observe(rootRef.current);
    return () => observer.disconnect();
  }, [nearViewport]);
  useEffect(() => {
    if (!nearViewport) return;
    const controller = new AbortController();
    const { signal } = controller;
    fetch('/api/filters', { signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((j) => setCategories((j.categories ?? []).filter((c: Category) => !c.type || c.type === 'ai_tool').sort(byPopularity).slice(0, 18)))
      .catch(() => undefined);
    // Top free & OSS: interleave popular Open Source with popular Free so
    // OSS entries carry their OPEN SOURCE badge instead of hiding as FREE.
    const load = (pricing: string) => fetch(aiToolsEndpoint(`/api/ai-tools?limit=5&page=1&sort=popular&pricing=${pricing}`), { signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((j) => (j.data ?? []).map(adaptTool) as DiscoverItem[])
      .catch(() => [] as DiscoverItem[]);
    Promise.all([load('open-source'), load('free')]).then(([oss, freeItems]) => {
      const seen = new Set<string>(); const merged: DiscoverItem[] = [];
      for (let i = 0; i < 5 && merged.length < 5; i++) {
        for (const item of [oss[i], freeItems[i]]) {
          if (!item || seen.has(item.id) || merged.length >= 5) continue;
          seen.add(item.id);
          // Tagged opensource but priced Free (Ollama, LangChain): badge the truth.
          merged.push(item.tags.some((tag) => /^(opensource|open-source)$/i.test(tag)) ? { ...item, pricing: 'Open Source' } : item);
        }
      }
      setFree(merged);
    });
    return () => controller.abort();
  }, [nearViewport]);

  return (
    <div ref={rootRef} className="mt-12 grid gap-10 lg:grid-cols-2">
      <section aria-labelledby="browse-categories">
        <div className="flex items-end justify-between gap-3">
          <h2 id="browse-categories" className="text-xl font-black tracking-tight text-zinc-950 dark:text-zinc-50">{t('browseCategories')}</h2>
          <Link to="/tools" className="inline-flex shrink-0 items-center gap-1 text-sm font-bold text-amber-800 hover:text-amber-900 dark:text-amber-300">
            {t('seeAll')} <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {(categories.length ? categories : []).map((category) => (
            <Link
              key={category._id}
              to={`/tools?category=${encodeURIComponent(category.name)}`}
              className="rounded-full border border-black/10 bg-white px-3.5 py-1.5 text-sm font-semibold text-zinc-700 transition-colors hover:border-amber-500 hover:text-zinc-950 dark:border-white/10 dark:bg-[#14120e] dark:text-zinc-200 dark:hover:border-amber-400 dark:hover:text-zinc-50"
            >
              {translateCategory(locale, category.name)}
            </Link>
          ))}
          {!categories.length && Array.from({length:12}).map((_,i)=><span key={i} aria-hidden="true" className="h-8 w-24 rounded-full bg-black/[0.06] dark:bg-white/[0.07]" />)}
        </div>
      </section>

      <SectionShell title={t('freeOpen')} href="/tools?pricing=free"><Rows items={free} /></SectionShell>
    </div>
  );
}
