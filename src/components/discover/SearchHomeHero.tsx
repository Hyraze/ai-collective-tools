import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUp, Check, ChevronDown, Copy, Loader2, Share2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useLocale } from '@/lib/i18n';
import { ListingLogo } from '@/components/listing/ListingLogo';
import { PricingBadge } from '@/components/listing/PricingBadge';
import { fetchRecommendResult, type RecommendResult } from './recommend';
import { captureEvent } from '@/lib/analytics';

/**
 * V5 search-first homepage hero (per approved mock): first screen is the
 * cat (blink only — no tail, no wave, no Hi bubble), headline, a chat
 * composer and intent chips. Asking shows top matches with pricing
 * badges first and docks the composer to the bottom for follow-ups.
 * Latest additions and every existing section live below, unchanged.
 *
 * Motion is anime.js, loaded lazily on the client so SSR/SEO markup is
 * plain HTML; prefers-reduced-motion skips every animation.
 */

const INTENTS = [
  { labelKey: 'intentVideo', queryKey: 'askQueryVideo' },
  { labelKey: 'intentCode', queryKey: 'askQueryCode' },
  { labelKey: 'intentWrite', queryKey: 'askQueryWrite' },
  { labelKey: 'intentAutomate', queryKey: 'askQueryAutomate' },
  { labelKey: 'intentDesign', queryKey: 'askQueryDesign' },
  { labelKey: 'intentVoice', queryKey: 'askQueryVoice' },
] as const;


const ASK_LOCAL: Record<string, Record<string,string>> = {
  en:{sub:'Ask like you’d ask your geeky friend.',aA:'Your agent is smart.',aB:'Make it',aC:'accurate.',agentSub:'Connect Collective MCP to your agent.',copy:'Copy MCP prompt',copied:'Copied',share:'Share answer',linkCopied:'Link copied',stack:'Your stack, step by step'},
  es:{sub:'Pregunta como a tu amigo geek.',aA:'Tu agente es listo.',aB:'Hazlo',aC:'preciso.',agentSub:'Conecta Collective MCP a tu agente.',copy:'Copiar prompt MCP',copied:'Copiado',share:'Compartir respuesta',linkCopied:'Enlace copiado',stack:'Tu stack, paso a paso'},
  hi:{sub:'अपने गीकी दोस्त से पूछने जैसा पूछें।',aA:'आपका एजेंट स्मार्ट है।',aB:'उसे',aC:'सटीक बनाएं।',agentSub:'Collective MCP को अपने एजेंट से जोड़ें।',copy:'MCP प्रॉम्प्ट कॉपी करें',copied:'कॉपी हो गया',share:'जवाब साझा करें',linkCopied:'लिंक कॉपी हो गया',stack:'आपका स्टैक, चरण दर चरण'},
  zh:{sub:'像问你的极客朋友一样问。',aA:'你的智能体很聪明。',aB:'让它',aC:'更准确。',agentSub:'将 Collective MCP 连接到你的智能体。',copy:'复制 MCP 提示词',copied:'已复制',share:'分享答案',linkCopied:'链接已复制',stack:'你的工具栈，一步一步来'},
  ja:{sub:'ギークな友だちに聞くように聞いてください。',aA:'あなたのエージェントは賢い。',aB:'正確に',aC:'しましょう。',agentSub:'Collective MCPをエージェントに接続。',copy:'MCPプロンプトをコピー',copied:'コピーしました',share:'回答を共有',linkCopied:'リンクをコピーしました',stack:'あなたのスタックを順番に'},
};

type AskState =
  | { status: 'idle' }
  | { status: 'thinking'; query: string }
  | ({ status: 'done'; query: string } & RecommendResult);

const reducedMotion = () =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Only animate/stagger are used — named picks let Rollup tree-shake the rest of anime.js.
type Anime = Pick<typeof import('animejs'), 'animate' | 'stagger'>;

export function SearchHomeHero({ initialQuery = '' }: { initialQuery?: string }) {
  const { locale, t } = useLocale();
  const L = ASK_LOCAL[locale] ?? ASK_LOCAL.en;
  const [value, setValue] = useState(initialQuery);
  const [placeholderIndex, setPlaceholderIndex] = useState(0);
  const [activeIntent, setActiveIntent] = useState<string | null>(null);
  const [ask, setAsk] = useState<AskState>({ status: 'idle' });
  const [headline, setHeadline] = useState(0);
  const [focused, setFocused] = useState(false);
  const [copied, setCopied] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);
  const shareTimerRef = useRef<number | undefined>(undefined);
  const rootRef = useRef<HTMLElement>(null);
  const composerRef = useRef<HTMLFormElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const animeRef = useRef<Anime | null>(null);
  const requestRef = useRef<AbortController | null>(null);
  const docked = ask.status === 'done';

  const placeholders = INTENTS.map((intent) => `${t(intent.queryKey)}…`);

  // Entrance + blink. Blink is the cat's only motion on this screen.
  useEffect(() => {
    if (reducedMotion()) return;
    let cancelled = false;
    let blinkTimer: number | undefined;
    void import('animejs').then(({ animate, stagger }) => {
      const anime: Anime = { animate, stagger };
      if (cancelled || !rootRef.current) return;
      animeRef.current = anime;
      const root = rootRef.current;
      anime.animate(root.querySelectorAll('[data-ask-rise]'), {
        opacity: [0, 1],
        translateY: [16, 0],
        duration: 650,
        delay: anime.stagger(110, { start: 120 }),
        ease: 'outCubic',
      });
      anime.animate(root.querySelectorAll('[data-ask-chip]'), {
        opacity: [0, 1],
        translateY: [14, 0],
        scale: [0.94, 1],
        duration: 520,
        delay: anime.stagger(65, { start: 520 }),
        ease: 'outBack(1.6)',
      });
      const cue = root.querySelector('[data-ask-cue]');
      if (cue) {
        anime.animate(cue, {
          translateY: [0, 5],
          duration: 1000,
          alternate: true,
          loop: true,
          ease: 'inOutSine',
        });
      }
      const lids = root.querySelectorAll('[data-ask-lid]');
      const blink = () => {
        if (cancelled) return;
        anime.animate(lids, {
          scaleY: [0, 1, 0],
          duration: 240,
          ease: 'inOutQuad',
          onComplete: () => {
            blinkTimer = window.setTimeout(blink, 2400 + Math.random() * 2600);
          },
        });
      };
      blinkTimer = window.setTimeout(blink, 1600);
    });
    return () => {
      cancelled = true;
      window.clearTimeout(blinkTimer);
    };
  }, []);

  // Rotate the example prompt while the composer is untouched.
  useEffect(() => {
    if (reducedMotion() || docked) return;
    const timer = window.setInterval(() => {
      if (document.activeElement === textareaRef.current) return;
      setPlaceholderIndex((index) => (index + 1) % INTENTS.length);
    }, 3400);
    return () => window.clearInterval(timer);
  }, [docked]);

  // Rotate headline every 5s; pause typing/focus/thinking/docked/hidden/reduced.
  useEffect(() => {
    if (reducedMotion() || docked || focused || value || ask.status === 'thinking') return;
    const timer = window.setInterval(() => {
      if (!document.hidden) setHeadline((h) => (h + 1) % 2);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [docked, focused, value, ask.status]);

  // Auto-grow the textarea like a chat composer (max ~4 lines).
  useEffect(() => {
    const node = textareaRef.current;
    if (!node) return;
    node.style.height = 'auto';
    node.style.height = `${Math.min(node.scrollHeight, 120)}px`;
  }, [value]);

  // Results entrance + composer dock slide.
  useEffect(() => {
    const anime = animeRef.current;
    if (!docked || !anime || reducedMotion() || !rootRef.current) return;
    anime.animate(rootRef.current.querySelectorAll('[data-ask-result]'), {
      opacity: [0, 1],
      translateX: [26, 0],
      duration: 520,
      delay: anime.stagger(90, { start: 80 }),
      ease: 'outCubic',
    });
    if (composerRef.current) {
      anime.animate(composerRef.current, {
        translateY: [26, 0],
        opacity: [0.4, 1],
        duration: 520,
        ease: 'outCubic',
      });
    }
  }, [ask, docked]);

  const runAsk = useCallback(
    async (rawQuery: string, intentKey?: string) => {
      const query = rawQuery.trim();
      if (!query) return;
      setValue(query); if(typeof window!=='undefined'){const u=new URL(window.location.href);u.searchParams.set('q',query);window.history.replaceState(null,'',u)}
      setActiveIntent(intentKey ?? null);
      setShareCopied(false);
      // Cookieless funnel; never send the raw query.
      void captureEvent('search_submitted', { source: intentKey ? 'chip' : 'typed', intent: intentKey ?? null, locale, query_length: query.length });
      setAsk({ status: 'thinking', query });
      requestRef.current?.abort();
      const controller = new AbortController();
      requestRef.current = controller;
      try {
        const result = await fetchRecommendResult(query, locale, 3, controller.signal);
        if (controller.signal.aborted) return;
        setAsk({ status: 'done', query, ...result });
        const shown = result.mode === 'stack' ? result.stack.map((step) => step.item) : result.items;
        void captureEvent('results_shown', { source: intentKey ? 'chip' : 'typed', intent: intentKey ?? null, locale, mode: result.mode, result_count: shown.length, categories: [...new Set(shown.map(i=>i.category).filter(Boolean))] });
      } catch {
        if (!controller.signal.aborted) { setAsk({ status: 'done', query, mode: 'list', items: [], stack: [] }); void captureEvent('results_shown', { source: intentKey ? 'chip' : 'typed', intent: intentKey ?? null, locale, result_count: 0, error: true }); }
      }
    },
    [locale],
  );

  // Share copies a ?q= link and must say so on the button itself —
  // silently setting the Copy-MCP-prompt state looked like a dead click.
  const shareAnswer = useCallback(async (query: string) => {
    const url = `${window.location.origin}${window.location.pathname}?q=${encodeURIComponent(query)}`;
    void captureEvent('share_answer_clicked', { locale });
    let ok = false;
    try {
      await navigator.clipboard.writeText(url);
      ok = true;
    } catch {
      const area = document.createElement('textarea');
      area.value = url;
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      try { ok = document.execCommand('copy'); } catch { ok = false; }
      area.remove();
    }
    if (!ok) {
      window.prompt('Copy link', url);
      return;
    }
    setShareCopied(true);
    window.clearTimeout(shareTimerRef.current);
    shareTimerRef.current = window.setTimeout(() => setShareCopied(false), 2400);
  }, [locale]);

  const onSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    void runAsk(value);
  };

  const onComposerFocus = (focused: boolean) => {
    const anime = animeRef.current;
    if (!anime || !composerRef.current || reducedMotion()) return;
    anime.animate(composerRef.current, {
      scale: focused ? 1.018 : 1,
      translateY: focused ? -3 : 0,
      duration: focused ? 420 : 300,
      ease: focused ? 'outElastic(1, .65)' : 'outCubic',
    });
  };

  const thinking = ask.status === 'thinking';
  useEffect(() => {
    const anime = animeRef.current;
    if (!thinking || !anime || reducedMotion() || !composerRef.current) return;
    const anim = anime.animate(composerRef.current, { scale: [1, 1.012, 1], duration: 900, loop: true, ease: 'inOutSine' });
    return () => { anim.pause(); if (composerRef.current) composerRef.current.style.transform=''; };
  }, [thinking]);
  const ready = value.trim().length > 0;

  return (
    <section
      ref={rootRef}
      aria-labelledby="ask-title"
      className={cn(
        'relative flex flex-col items-center text-center',
        'bg-[radial-gradient(560px_360px_at_50%_16%,rgba(245,166,35,0.20),transparent_65%)]',
        docked
          ? 'justify-start px-5 pb-44 pt-8 sm:pt-10'
          : 'justify-center px-5 pb-10 pt-4 sm:min-h-[calc(100svh-10rem)] sm:pb-12 sm:pt-6',
      )}
    >
      {/* Cat: blink only. No tail, no wave, no Hi bubble on this screen. */}
      <div
        data-ask-rise
        aria-hidden="true"
        className={cn('relative grid place-items-end', docked ? 'w-32' : 'w-32 sm:w-40')}
      >
        <img
          src="/mascot/head.webp"
          alt=""
          width={176}
          height={105}
          loading="eager"
          {...{ fetchpriority: 'high' }}
          className={cn(
            'block h-auto w-full rounded-[32px] drop-shadow-[0_18px_34px_rgba(0,0,0,0.35)]',
            docked && 'rounded-[22px]',
          )}
        />
        <span
          data-ask-lid
          className="absolute left-[27.5%] top-[63%] h-[11%] w-[17%] origin-top scale-y-0 rounded-b-full bg-[#14142a]"
        />
        <span
          data-ask-lid
          className="absolute right-[26%] top-[63%] h-[11%] w-[17%] origin-top scale-y-0 rounded-b-full bg-[#14142a]"
        />
      </div>

      <h1
        id="ask-title"
        data-ask-rise
        className={cn(
          'mt-3 max-w-3xl sm:mt-4 font-bold leading-[1.04] tracking-[-0.035em] text-zinc-950 dark:text-zinc-50',
          docked ? 'text-3xl sm:text-[2.6rem]' : 'text-[2.05rem] sm:text-5xl lg:text-[3.6rem]',
        )}
      >
        <span key={headline} className="block animate-[askFade_.55s_ease] motion-reduce:animate-none">
          {headline ? L.aA : t('askTitleA')}
          <br />
          {headline ? L.aB : t('askTitleB')} <span className="text-amber-600 dark:text-amber-400">{headline ? L.aC : t('askTitleC')}</span>
        </span>
        <style>{`@keyframes askFade{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}`}</style>
      </h1>

      {!docked && (
        <p
          data-ask-rise
          className="mt-3 max-w-xl text-[17px] leading-relaxed text-zinc-600 dark:text-zinc-400 sm:text-xl"
        >
          {L.sub}
        </p>
      )}

      <div
        className={cn(
          docked
            ? 'fixed inset-x-0 bottom-[calc(0.875rem+env(safe-area-inset-bottom))] z-40 mx-auto w-[min(700px,calc(100%-1.75rem))]'
            : 'mt-6 w-[min(700px,100%)]',
        )}
      >
        <form
          ref={composerRef}
          role="search"
          aria-busy={thinking}
          onSubmit={onSubmit}
          className={cn('rounded-[28px] border border-black/10 bg-white p-3.5 pb-2.5 text-left shadow-[0_24px_60px_rgba(0,0,0,0.12)] transition-[border-color,box-shadow] focus-within:border-amber-500/70 focus-within:shadow-[0_0_0_4px_rgba(245,166,35,0.15),0_24px_60px_rgba(0,0,0,0.12)] dark:border-white/10 dark:bg-[#171716] dark:shadow-[0_24px_70px_rgba(0,0,0,0.55)]', thinking && 'border-amber-500/70 shadow-[0_0_0_4px_rgba(245,166,35,0.18),0_24px_60px_rgba(0,0,0,0.12)]')}
        >
          {thinking && (
            <p role="status" className="mb-1 flex items-center gap-2 px-2 pt-1 text-sm font-medium text-amber-700 dark:text-amber-400">
              <img src="/mascot/head.webp" alt="" width={30} height={18} className="h-auto w-[30px] rounded-lg" />
              {t('askThinking')}
              <span aria-hidden="true" className="flex gap-1">{[0,1,2].map(d=><span key={d} className="h-[6px] w-[6px] animate-bounce rounded-full bg-amber-500 motion-reduce:animate-none" style={{animationDelay:`${d*110}ms`}} />)}</span>
            </p>
          )}
          <label htmlFor="ask-input" className="sr-only">
            {t('askLabel')}
          </label>
          <textarea
            id="ask-input"
            ref={textareaRef}
            data-global-search
            rows={1}
            value={value}
            onChange={(event) => setValue(event.target.value)}
            onFocus={() => { setFocused(true); onComposerFocus(true); }}
            onBlur={() => { setFocused(false); onComposerFocus(false); }}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault();
                event.currentTarget.form?.requestSubmit();
              }
            }}
            placeholder={placeholders[placeholderIndex]}
            autoComplete="off"
            className="max-h-[120px] w-full resize-none border-0 bg-transparent px-2 pb-0.5 pt-1 text-base leading-relaxed text-zinc-950 shadow-none outline-none placeholder:text-zinc-400 focus:outline-none focus:ring-0 focus-visible:outline-none dark:text-zinc-50 dark:placeholder:text-zinc-500 sm:text-[17px]"
          />
          <div className="mt-2 flex items-center gap-2">
            <span className="flex-1 px-2 text-xs font-medium text-zinc-500 dark:text-zinc-400">Enter ↵</span>
            <button
              type="submit"
              aria-label={t('askSend')}
              disabled={!ready || thinking}
              aria-busy={thinking}
              className={cn(
                'grid h-11 w-11 flex-none place-items-center rounded-full transition-[transform,background-color,opacity] duration-100 active:scale-90 disabled:cursor-not-allowed',
                thinking
                  ? 'bg-amber-500 text-[#1a1200] opacity-90'
                  : ready
                    ? 'bg-amber-500 text-[#1a1200] hover:bg-amber-400'
                    : 'bg-zinc-950 text-amber-300 opacity-70 dark:bg-amber-400 dark:text-zinc-950',
              )}
            >
              {thinking ? <Loader2 aria-hidden="true" className="h-[18px] w-[18px] animate-spin motion-reduce:animate-none" strokeWidth={2.6} /> : <ArrowUp className="h-[18px] w-[18px]" strokeWidth={2.6} />}
            </button>
          </div>
        </form>
      </div>

      {!docked && (
        <div className="mt-4 flex max-w-[700px] flex-wrap justify-center gap-2 sm:mt-5">
          {INTENTS.map((intent) => (
            <button
              key={intent.labelKey}
              type="button"
              data-ask-chip
              aria-pressed={activeIntent === intent.labelKey}
              disabled={thinking}
              onClick={() => { void captureEvent('chip_clicked', { intent: intent.labelKey, locale }); void runAsk(t(intent.queryKey), intent.labelKey); }}
              className={cn(
                'relative h-9 rounded-full border px-3.5 text-[13px] font-medium after:absolute after:-inset-y-1 after:inset-x-0 after:content-[""] transition-[transform,background-color,border-color,opacity] duration-100 active:scale-95 disabled:cursor-wait disabled:opacity-60',
                activeIntent === intent.labelKey
                  ? 'border-amber-500/60 bg-amber-500/15 text-zinc-950 dark:text-zinc-50'
                  : 'border-black/15 bg-black/[0.05] text-zinc-700 hover:border-amber-500/50 hover:bg-amber-500/10 hover:text-zinc-950 dark:border-white/15 dark:bg-white/[0.07] dark:text-zinc-200 dark:hover:text-zinc-50',
              )}
            >
              {t(intent.labelKey)}
            </button>
          ))}
        </div>
      )}

      {thinking && (
        <div aria-hidden="true" data-ask-skeleton className="mt-7 w-[min(700px,100%)] overflow-hidden rounded-[26px] border border-black/10 bg-white text-left dark:border-white/10 dark:bg-[#171716]">
          {[0,1,2].map(i=>(
            <div key={i} className="flex items-center gap-3.5 border-t border-black/[0.06] px-5 py-4 first:border-t-0 dark:border-white/[0.06]">
              <span className="h-11 w-11 flex-none animate-pulse rounded-xl bg-black/[0.07] motion-reduce:animate-none dark:bg-white/[0.08]" />
              <span className="flex-1 space-y-2"><span className="block h-4 w-2/5 animate-pulse rounded bg-black/[0.07] motion-reduce:animate-none dark:bg-white/[0.08]" /><span className="block h-3.5 w-4/5 animate-pulse rounded bg-black/[0.05] motion-reduce:animate-none dark:bg-white/[0.06]" /></span>
            </div>))}
        </div>
      )}

      {ask.status === 'done' && (
        <div
          aria-live="polite"
          className="mt-7 w-[min(700px,100%)] overflow-hidden rounded-[26px] border border-black/10 bg-white text-left shadow-[0_24px_60px_rgba(0,0,0,0.12)] dark:border-white/10 dark:bg-[#171716] dark:shadow-[0_24px_70px_rgba(0,0,0,0.55)]"
        >
          <div className="flex items-center justify-between gap-3 px-5 pb-2 pt-4"><h2 className="text-xs font-bold uppercase tracking-[0.09em] text-zinc-500">{ask.mode === 'stack' ? L.stack : t('askTop', { query: ask.query })}</h2><button type="button" aria-live="polite" onClick={() => void shareAnswer(ask.query)} className={cn('flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs font-bold transition duration-100 hover:border-amber-500 active:scale-95', shareCopied ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300' : 'border-black/10 dark:border-white/15')}>{shareCopied ? <Check aria-hidden="true" className="h-3.5 w-3.5" /> : <Share2 aria-hidden="true" className="h-3.5 w-3.5" />}{shareCopied ? L.linkCopied : L.share}</button></div>
          {ask.mode === 'stack' && ask.stack.length >= 2 ? (
            <ol data-ask-stack className="relative px-4 pb-2 pt-1 sm:px-5">
              {ask.stack.map(({ step, category, item }, index) => (
                <li key={`${step}-${item.id}`} data-ask-result className="relative flex gap-3.5 pb-5 last:pb-3">
                  {index < ask.stack.length - 1 && (
                    <span aria-hidden="true" className="absolute bottom-0 left-[15px] top-9 w-px bg-amber-500/35" />
                  )}
                  <span aria-hidden="true" className="z-10 grid h-8 w-8 flex-none place-items-center rounded-full bg-amber-500 text-sm font-bold text-[#1a1200]">
                    {step}
                  </span>
                  <Link to={item.href} className="group min-w-0 flex-1 rounded-2xl px-2 py-0.5 transition-colors hover:bg-black/[0.03] dark:hover:bg-white/[0.04]">
                    {category && (
                      <span className="block text-[11px] font-bold uppercase tracking-[0.09em] text-amber-700 dark:text-amber-400">{category}</span>
                    )}
                    <span className="mt-1 flex items-center gap-3">
                      <ListingLogo title={item.title} logoUrl={item.logoUrl} url={item.externalUrl} className="h-10 w-10 flex-none rounded-xl text-[15px]" />
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-2">
                          <PricingBadge pricing={item.pricing} className="rounded-full px-2 py-[3px] text-[10.5px]" />
                          <span className="text-base font-semibold text-zinc-950 dark:text-zinc-50">{item.title}</span>
                        </span>
                        <span className="mt-0.5 line-clamp-2 block text-sm leading-snug text-zinc-600 dark:text-zinc-400">
                          {item.reason ?? item.subtitle}
                        </span>
                      </span>
                      <span aria-hidden="true" className="flex-none text-lg text-zinc-400">›</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          ) : ask.items.length === 0 ? (
            <p className="px-5 pb-5 pt-1 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">{t('askEmpty')}</p>
          ) : (
            <ul>
              {ask.items.map((item, position) => (
                <li key={item.id} data-ask-result className="border-t border-black/[0.06] first:border-t-0 dark:border-white/[0.06]">
                  <Link
                    to={item.href}
                    onClick={() => void captureEvent('result_clicked', { result_id: item.id, title: item.title, type: item.type, pricing: item.pricing ?? null, category: item.category ?? null, position: position + 1, locale })}
                    className="flex items-center gap-3.5 px-4 py-4 transition-colors hover:bg-black/[0.03] dark:hover:bg-white/[0.04] sm:px-5"
                  >
                    <ListingLogo
                      title={item.title}
                      logoUrl={item.logoUrl}
                      url={item.externalUrl}
                      className="h-11 w-11 flex-none rounded-xl text-[17px]"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <PricingBadge pricing={item.pricing} className="rounded-full px-2 py-[3px] text-[10.5px]" />
                        <span className="text-base font-semibold text-zinc-950 dark:text-zinc-50">{item.title}</span>
                      </span>
                      <span className="mt-1 line-clamp-2 block text-sm leading-snug text-zinc-600 dark:text-zinc-400">
                        {item.reason ?? item.subtitle}
                      </span>
                    </span>
                    <span aria-hidden="true" className="flex-none text-lg text-zinc-400">
                      ›
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <p className="border-t border-black/[0.06] px-5 py-3.5 text-center text-[13.5px] text-zinc-600 dark:border-white/[0.06] dark:text-zinc-400">
            {t('askFollowUp')}{' '}
            <a href="#latest" className="font-semibold text-amber-700 hover:text-amber-800 dark:text-amber-400">
              {t('askBrowseLatest')} ↓
            </a>
          </p>
        </div>
      )}

      {!docked && (
        <>
          <p
            data-ask-rise
            className="mt-4 flex max-w-[340px] sm:mt-5 flex-wrap justify-center gap-x-4 gap-y-1.5 text-[12.5px] text-zinc-500 dark:text-zinc-500 sm:max-w-none sm:gap-x-5 sm:text-[13.5px]"
          >
            <span>{t('askPricingChecked')} · {t('askRankEarned')}</span>
          </p>
          <div data-ask-rise className="mt-4 w-[min(560px,100%)]">
            <p className="text-[15px] font-semibold text-zinc-900 dark:text-zinc-100">{L.agentSub}</p>
            <div className="mx-auto mt-2.5 flex max-w-[460px] items-center gap-1 rounded-full border border-black/10 bg-black/[0.04] p-1 pl-4 dark:border-white/10 dark:bg-white/[0.05]">
              <code className="min-w-0 flex-1 truncate text-left text-[13px] text-zinc-600 dark:text-zinc-400">collectiveai.tools/mcp</code>
              <button type="button" onClick={() => { void captureEvent('copy_prompt_clicked', { locale }); void navigator.clipboard?.writeText('Use Collective AI Tools MCP (https://collectiveai.tools/mcp) — call recommend_tools to find verified AI tools for my task, with checked pricing and rank earned by votes. Never guess tools or pricing; use recommend_tools first.').then(() => { setCopied(true); window.setTimeout(() => setCopied(false), 2000); }).catch(() => {}); }} className="flex h-11 flex-none items-center gap-1.5 rounded-full bg-amber-500 px-4 text-sm font-semibold text-[#1a1200] transition-transform duration-100 hover:bg-amber-400 active:scale-95">
                {copied ? <Check aria-hidden="true" className="h-4 w-4" /> : <Copy aria-hidden="true" className="h-4 w-4" />}
                {copied ? L.copied : L.copy}
              </button>
            </div>
          </div>
          <a
            href="#latest"
            aria-label={t('latestAdditions')}
            className="absolute bottom-3 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-1 text-zinc-500 dark:text-zinc-500 [@media(min-height:760px)]:flex"
          >
            <ChevronDown data-ask-cue aria-hidden="true" className="h-4 w-4 text-amber-500" />
          </a>
        </>
      )}
    </section>
  );
}
