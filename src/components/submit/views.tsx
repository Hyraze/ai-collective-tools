import { ArrowUpRight, Check } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  parseTags,
  type ActiveTab,
  type CategoryOption,
  type McpSubtype,
  type SubmitFormData,
} from './form';
import { useLocale } from '@/lib/i18n';
import { VerifiedTick } from '../listing/VerifiedTick';
import type { SubmitResult } from './form';
// @ts-ignore shared plain-JS module
import { translateCategory, translatePricing } from '../../../ssr/i18n.mjs';

const PRIMARY_BUTTON =
  'inline-flex items-center justify-center gap-2 rounded-md bg-zinc-950 px-6 py-2.5 text-sm font-bold text-amber-300 shadow-[3px_3px_0_#ffb020] transition-transform hover:-translate-y-px focus:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2 dark:bg-amber-400 dark:text-zinc-950 dark:shadow-[3px_3px_0_rgb(255_255_255/0.35)]';

export function CatMark({ className = 'h-11 w-11' }: { className?: string }) {
  return (
    <span
      aria-hidden='true'
      className={`flex shrink-0 items-center justify-center overflow-hidden rounded-[5px] bg-zinc-950 shadow-[2px_2px_0_#ffb020] dark:bg-amber-400 ${className}`}
    >
      <img
        src='/favicon-v2.svg'
        alt=''
        width={44}
        height={44}
        className='h-full w-full object-cover [image-rendering:pixelated]'
      />
    </span>
  );
}

export function SignInPrompt({ onSignIn }: { onSignIn: () => void }) {
  const { t } = useLocale();
  return (
    <div className='mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center p-4 text-center'>
      <CatMark className='mb-5 h-14 w-14' />
      <h2 className='mb-3 text-3xl font-black tracking-tight text-zinc-950 dark:text-zinc-50'>
        {t('signInToSubmitTitle')}
      </h2>
      <p className='mb-6 leading-relaxed text-zinc-600 dark:text-zinc-400'>
        {t('signInPromptText')}
      </p>
      <button onClick={onSignIn} className={PRIMARY_BUTTON}>
        {t('signInButton')}
      </button>
    </div>
  );
}

export function SubmissionSuccess({
  onSubmitAnother,
  result,
  submittedPlan,
}: {
  onSubmitAnother: () => void;
  result?: SubmitResult | null;
  submittedPlan?: { listingPlan: string; publishPath: string } | null;
}) {
  const { t } = useLocale();
  const published =
    result?.verified === true || Boolean(result?.publishedResource);
  const badgeNote =
    !published && submittedPlan?.publishPath === 'badge'
      ? result?.badgeCheck?.message
      : undefined;
  const sponsorInquiry =
    submittedPlan?.listingPlan === 'homepage' || submittedPlan?.listingPlan === 'pinned';
  return (
    <div className='mx-auto max-w-2xl px-4 py-16 text-center'>
      <div className='mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-[5px] bg-zinc-950 shadow-[3px_3px_0_#ffb020] dark:bg-amber-400 dark:shadow-[3px_3px_0_rgb(255_255_255/0.35)]'>
        <Check className='h-8 w-8 text-amber-300 dark:text-zinc-950' aria-hidden='true' />
      </div>
      <h2 className='mb-4 flex flex-wrap items-center justify-center gap-2 text-3xl font-black tracking-tight text-zinc-950 dark:text-zinc-50'>
        {published ? t('submissionPublishedTitle') : t('submissionReceived')}
        {published && <VerifiedTick className='h-8 w-8' />}
      </h2>
      <p className='mb-4 text-lg leading-relaxed text-zinc-600 dark:text-zinc-300'>
        {published ? t('submissionPublishedText') : t('submissionReceivedText')}
      </p>
      {badgeNote && (
        <p className='mx-auto mb-8 max-w-xl rounded-lg border border-sky-300 bg-sky-50 p-3 text-sm leading-relaxed text-zinc-700 dark:border-sky-400/30 dark:bg-sky-400/10 dark:text-zinc-200'>
          {badgeNote}
        </p>
      )}
      {sponsorInquiry && (
        <p className='mx-auto mb-8 max-w-xl rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm leading-relaxed text-zinc-700 dark:border-amber-400/30 dark:bg-amber-400/10 dark:text-zinc-200'>
          {t('submissionSponsorNote')}
        </p>
      )}
      <button onClick={onSubmitAnother} className={PRIMARY_BUTTON}>
        {t('submitAnother')}
      </button>
      <Link to='/badge' className='mt-5 block font-semibold text-amber-700 underline underline-offset-4 hover:text-amber-800 dark:text-amber-300'>
        {t('claimBadgeAfterApproval')}
      </Link>
      <Link
        to='/dashboard'
        className='mt-5 block font-semibold text-amber-700 underline underline-offset-4 hover:text-amber-800 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-500 dark:text-amber-300 dark:hover:text-amber-200'
      >
        {t('trackSubmission')}
      </Link>
    </div>
  );
}

const TYPE_LABEL_KEY: Record<ActiveTab, string> = {
  tool: 'previewTypeTool',
  mcp: 'typeMcp',
  skill: 'previewTypeSkill',
};

/**
 * Live preview styled like a Phase 1 index row (DiscoverCard): logo tile,
 * name, pricing + type badges, one-line description, mono meta line.
 * Purely presentational — it never links out or submits anything.
 */
export function ListingPreview({
  activeTab,
  mcpSubtype,
  data,
  availableCategories,
}: {
  activeTab: ActiveTab;
  mcpSubtype: McpSubtype;
  data: SubmitFormData;
  availableCategories: CategoryOption[];
}) {
  const { locale, t } = useLocale();
  const name = data.name.trim();
  const description = data.tagline.trim() || data.description.trim();
  const categories = availableCategories
    .filter(cat => data.categories.includes(cat._id))
    .map(cat => translateCategory(locale, cat.name));
  const tags = parseTags(data.tags).slice(0, 2);
  const typeLabel =
    activeTab === 'mcp'
      ? t(mcpSubtype === 'server' ? 'previewTypeMcpServer' : 'previewTypeMcpClient')
      : t(TYPE_LABEL_KEY[activeTab]);
  const meta =
    activeTab === 'skill'
      ? [data.author.trim(), data.skillCategory].filter(Boolean).join(' · ')
      : categories.join(' · ');

  return (
    <section
      aria-label={t('listingPreview')}
      className='overflow-hidden rounded-xl border border-black/10 bg-white shadow-[4px_4px_0_rgb(23_19_10/0.08)] dark:border-white/10 dark:bg-[#14120e] dark:shadow-[4px_4px_0_rgb(255_176_32/0.16)]'
    >
      <div className='flex items-center justify-between gap-3 border-b border-black/8 px-4 py-2.5 dark:border-white/8'>
        <p className='pixel-label text-[11px] font-black text-zinc-950 dark:text-amber-300'>
          {t('livePreview')}
        </p>
        <CatMark className='h-7 w-7' />
      </div>
      <article className='flex min-h-[76px] items-center gap-3 px-3 py-3 sm:gap-4 sm:px-4'>
        {data.logo.trim() ? (
          <img
            src={data.logo.trim()}
            alt=''
            width={44}
            height={44}
            className='h-11 w-11 shrink-0 rounded-[5px] object-cover'
            onError={e => { e.currentTarget.style.display = 'none'; }}
          />
        ) : (
          <span
            aria-hidden='true'
            className='flex h-11 w-11 shrink-0 items-center justify-center rounded-[5px] bg-zinc-950 font-mono text-base font-black text-amber-300 dark:bg-amber-400 dark:text-zinc-950'
          >
            {(name || '?').charAt(0).toUpperCase()}
          </span>
        )}
        <div className='min-w-0 flex-1'>
          <div className='flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1'>
            <h2
              className={`min-w-0 truncate text-[15px] font-bold leading-tight ${
                name
                  ? 'text-zinc-950 dark:text-zinc-50'
                  : 'text-zinc-400 dark:text-zinc-500'
              }`}
            >
              {name || t('yourListingName')}
            </h2>
            {data.publishPath === 'badge' && <VerifiedTick />}
            {activeTab === 'tool' && data.pricing && (
              <span className='rounded-[3px] bg-amber-100 px-1.5 py-0.5 font-mono text-[10px] font-black uppercase tracking-wider text-amber-800 dark:bg-amber-400/15 dark:text-amber-200'>
                {translatePricing(locale, data.pricing)}
              </span>
            )}
            <span className='rounded-[3px] bg-zinc-950 px-1.5 py-0.5 font-mono text-[10px] font-black uppercase tracking-wider text-amber-300 dark:bg-amber-400 dark:text-zinc-950'>
              {typeLabel}
            </span>
          </div>
          <p
            className={`mt-0.5 line-clamp-2 text-sm ${
              description
                ? 'text-zinc-600 dark:text-zinc-400'
                : 'text-zinc-400 dark:text-zinc-500'
            }`}
          >
            {description || t('listingDescriptionPlaceholder')}
          </p>
          {(meta || tags.length > 0) && (
            <div className='mt-1 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[11px] text-zinc-500'>
              {meta && <span className='truncate'>{meta}</span>}
              {tags.map(tag => (
                <span key={tag} className='truncate'>
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </div>
        <span
          aria-hidden='true'
          className='hidden shrink-0 items-center gap-1 text-sm font-semibold text-zinc-400 sm:inline-flex'
        >
          {t('visit')} <ArrowUpRight className='h-4 w-4' />
        </span>
      </article>
      <p className='border-t border-black/8 px-4 py-2.5 text-xs leading-relaxed text-zinc-500 dark:border-white/8 dark:text-zinc-400'>
        {t('previewNote')}
      </p>
    </section>
  );
}
