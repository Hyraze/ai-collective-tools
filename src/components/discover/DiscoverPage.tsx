import { lazy, Suspense, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import SEO from '@/components/SEO';
import ErrorBoundary from '@/components/ErrorBoundary';
import { homeStructuredData } from '../../../ssr/structured-data.mjs';
import { SearchHomeHero } from './SearchHomeHero';
import { SearchResults } from './SearchResults';
import { DiscoverBrowse } from './DiscoverBrowse';
import { DiscoverSections } from './DiscoverSections';
import { HOME_DESCRIPTION } from '../../../ssr/site-content.mjs';
// Lazy: favorites/collections pull zod — keep it out of the homepage bundle.
const SavedFavorites = lazy(() => import('../SavedFavorites'));
import { useLocale } from '@/lib/i18n';

/**
 * Search-first homepage: first screen asks the cat (V5), Latest
 * additions is the second screen, and every existing section —
 * browse sections, leaderboard, house promo, discovery sections,
 * SEO copy — is preserved below. A ?q= deep link still opens the
 * full grouped search results; ?saved=1 still opens favorites.
 */
export default function DiscoverPage() {
  const { locale, t } = useLocale();
  const [params] = useSearchParams();
  const query = params.get('q') ?? '';
  const [showFavorites, setShowFavorites] = useState(params.get('saved') === '1');

  const [prevSaved, setPrevSaved] = useState(params.get('saved'));
  if (params.get('saved') !== prevSaved) {
    setPrevSaved(params.get('saved'));
    if (params.get('saved') === '1') setShowFavorites(true);
  }

  const browsing = !query.trim() && !showFavorites;

  return (
    <ErrorBoundary>
      <SEO
        title={t('homeTitle')}
        description={locale === 'en' ? HOME_DESCRIPTION : t('homeDesc')}
        url="https://collectiveai.tools/"
        type="website"
        structuredData={homeStructuredData()}
      />
      <SearchHomeHero initialQuery={query} />

      <div className="relative mx-auto max-w-[1440px] px-4 pb-20 sm:px-6 lg:px-8">
        {browsing ? (
          <section id="latest" aria-label={t('latestAdditions')} className="scroll-mt-20 pt-8 sm:pt-10">
            <DiscoverBrowse showFavorites={false} />
          </section>
        ) : (
          <div className="mt-8">
            {query.trim() ? (
              <SearchResults query={query} showFavorites={showFavorites} />
            ) : (
              <Suspense fallback={null}><SavedFavorites /></Suspense>
            )}
          </div>
        )}

        <aside aria-label={t('housePromotionLabel')} className="mt-10 flex flex-col gap-3 rounded-xl border border-zinc-950 bg-zinc-950 px-5 py-4 text-zinc-100 shadow-[4px_4px_0_#ffb020] dark:border-amber-400/40 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm leading-relaxed">
            <span className="pixel-label mr-2 text-[10px] font-black text-amber-300">{t('house')}</span>
            {t('houseText')}
          </p>
          <Link to="/submit" className="inline-flex shrink-0 items-center gap-1.5 font-bold text-amber-300 hover:text-amber-200">
            {t('submitYourTool')} <ArrowRight aria-hidden="true" className="h-4 w-4" />
          </Link>
        </aside>

        {browsing && <nav aria-label="AI tool guides" className="mt-10 flex flex-wrap gap-2">{[['Video','best-ai-video-tools'],['Coding','best-ai-coding-tools'],['Writing','best-ai-writing-tools'],['Automation','best-ai-automation-tools'],['Design','best-ai-design-tools'],['Voice','best-ai-voice-tools']].map(([label,slug])=><Link key={slug} to={`/guides/${slug}`} className="rounded-full border border-black/10 bg-white px-4 py-2 text-sm font-bold text-zinc-700 transition-colors hover:border-amber-500 hover:text-zinc-950 dark:border-white/10 dark:bg-[#14120e] dark:text-zinc-200 dark:hover:text-zinc-50">{locale==='zh'?'指南：':''}Best AI tools for {label}</Link>)}</nav>}
        {browsing && <DiscoverSections />}

        <section aria-labelledby="what-is-collective" className="mt-16 grid gap-6 border-t border-black/10 pt-10 dark:border-white/10 md:grid-cols-3">
          <div>
            <h2 id="what-is-collective" className="text-xl font-black tracking-tight text-zinc-950 dark:text-zinc-50">{t('whatIs')}</h2>
            <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
              {t('whatIsText')}
            </p>
          </div>
          <div>
            <h2 className="text-xl font-black tracking-tight text-zinc-950 dark:text-zinc-50">{t('pricingQ')}</h2>
            <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
              {t('pricingText')}
            </p>
          </div>
          <div>
            <h2 className="text-xl font-black tracking-tight text-zinc-950 dark:text-zinc-50">{t('agentsQ')}</h2>
            <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
              {t('agentsText')}
            </p>
          </div>
        </section>
      </div>
    </ErrorBoundary>
  );
}
