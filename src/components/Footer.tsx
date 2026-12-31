/**
 * @license
 * MIT
 * Collective AI Tools (https://collectiveai.tools)
 */

import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { LanguagePicker, useLocale } from '../lib/i18n';
import { SocialLinks } from './SocialLinks';
// @ts-ignore shared plain-JS module
import { translateCategory } from '../../ssr/i18n.mjs';

const CATEGORIES = [
  'Developer Tools', 'Image Generator', 'Image Editing', 'Video', 'Writing', 'Marketing',
  'Productivity', 'Finance', 'Education', 'Design', 'Research', 'Audio & Speech',
];



const DigestSignup: React.FC = () => {
  const [email,setEmail]=useState(''); const [msg,setMsg]=useState('');
  return <form className="mt-5" onSubmit={async e=>{e.preventDefault();try{const r=await fetch('/api/digest/subscribe',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email})});setMsg(r.ok?'You are in. First digest Friday.':'Check that email and try again.');if(r.ok)setEmail('')}catch{setMsg('Could not save right now.')}}}>
    <label htmlFor="digest-email" className="text-sm font-bold text-zinc-100">5 verified AI tools & MCP servers every Friday</label>
    <div className="mt-2 flex max-w-sm gap-2"><input id="digest-email" type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@company.com" className="min-h-11 min-w-0 flex-1 rounded-md border border-white/20 bg-white/5 px-3 text-sm text-zinc-100 placeholder:text-zinc-400 focus-visible:outline-2 focus-visible:outline-amber-400"/><button className="min-h-11 shrink-0 rounded-md bg-amber-400 px-4 text-sm font-black text-zinc-950">Join</button></div>
    <p role="status" className="mt-2 text-xs text-zinc-400">{msg||'No sponsored fluff. Unsubscribe anytime.'}</p>
    <p className="mt-2 flex gap-3 text-xs"><a className="text-zinc-400 hover:text-amber-300" href="/feed/mcp.xml">Latest MCP RSS</a><a className="text-zinc-400 hover:text-amber-300" href="/feed/oss.xml">Open source RSS</a></p>
  </form>;
};

const Footer: React.FC = () => {
  const { locale, t } = useLocale();
  const currentYear = new Date().getFullYear();
  const heading = 'pixel-label text-[11px] font-black text-amber-300';
  const link = 'inline-flex min-h-10 items-center text-sm text-zinc-300 transition-colors hover:text-amber-300';

  return (
    <footer className="border-t-4 border-amber-400 bg-[#100e0a] pb-[env(safe-area-inset-bottom)] text-zinc-100 shadow-[0_100vh_0_0_#100e0a]">
      <div className="mx-auto grid max-w-[1440px] grid-cols-2 gap-x-6 gap-y-8 px-4 py-10 sm:px-6 lg:grid-cols-[1.4fr_1fr_1fr_1.4fr] lg:gap-10 lg:px-8">
        <div className="col-span-2 lg:col-span-1">
          <Link to="/" className="flex items-center gap-2.5" aria-label={t('homeAriaLabel')}>
            <span className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-[5px] bg-amber-400 shadow-[2px_2px_0_rgb(255_255_255/0.35)]">
              <img src="/favicon-v2.svg" alt="" width={40} height={40} className="h-full w-full object-cover [image-rendering:pixelated]" />
            </span>
            <span className="text-lg font-black tracking-tight">Collective AI Tools</span>
          </Link>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-zinc-400">
            {t('footerTagline')}
          </p>
          <p className="mt-4 font-mono text-xs text-zinc-400">{t('footerMeta')}</p>
          <SocialLinks className="mt-5" /><DigestSignup />
        </div>

        <nav aria-label={t('directory')}>
          <h2 className={heading}>{t('directory')}</h2>
          <ul className="mt-2 space-y-0.5">
            <li><Link className={link} to="/tools">{t('aiTools')}</Link></li>
            <li><Link className={link} to="/mcp-catalog">{t('mcpServers')}</Link></li>
            <li><Link className={link} to="/leaderboard">{t('leaderboard')}</Link></li>
            <li><Link className={link} to="/skills">{t('agentSkills')}</Link></li>
            <li><Link className={link} to="/prompts">{t('promptsLibrary')}</Link></li>
            <li><Link className={link} to="/trending">{t('trending')}</Link></li>
          </ul>
        </nav>

        <nav aria-label={t('project')}>
          <h2 className={heading}>{t('project')}</h2>
          <ul className="mt-2 space-y-0.5">
            <li><Link className={link} to="/about">{t('about')}</Link></li>
            <li><Link className={link} to="/faq">{t('faq')}</Link></li>
            <li><Link className={link} to="/guides">{locale==='zh'?'指南':'Guides'}</Link></li>
            <li><Link className={link} to="/blog">{t('blog')}</Link></li>
            <li><Link className={link} to="/submit">{t('submitATool')}</Link></li>
            <li><Link className={link} to="/badge">{t('getBadge')}</Link></li>
            <li><Link className={link} to="/mcp-tester">MCP tester</Link></li>
            <li><Link className={link} to="/llms-validator">llms.txt validator</Link></li>
            <li><Link className={link} to="/stacks">Starter stacks</Link></li>
            <li><Link className={link} to="/agents">{t('forAgents')}</Link></li>
            <li><Link className={link} to="/sponsor">{t('sponsor')}</Link></li>
          </ul>
        </nav>

        <nav aria-label={t('categories')} className="col-span-2 lg:col-span-1">
          <h2 className={heading}>{t('categories')}</h2>
          <ul className="mt-2 grid grid-cols-2 gap-x-4 gap-y-0.5">
            {CATEGORIES.map((category) => (
              <li key={category}>
                <Link className={link} to={`/tools?category=${encodeURIComponent(category)}`}>{translateCategory(locale, category)}</Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-[1440px] flex-col items-start gap-2 px-4 py-4 text-xs text-zinc-400 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-3 sm:px-6 lg:px-8">
          <p>© {currentYear} Collective AI Tools. {t('builtOpen')}</p>
          <Link className="inline-flex min-h-10 items-center hover:text-amber-300" to="/privacy">
            {t('yourDataRights')}
          </Link>
          <nav aria-label={t('legal')} className="flex items-center gap-4">
            <Link className="inline-flex min-h-10 items-center hover:text-amber-300" to="/terms">{t('terms')}</Link>
            <Link className="inline-flex min-h-10 items-center hover:text-amber-300" to="/privacy">{t('privacy')}</Link>
            <Link className="inline-flex min-h-10 items-center hover:text-amber-300" to="/sponsor">{t('sponsor')}</Link>
          </nav>
          <LanguagePicker />
        </div>
      </div>
    </footer>
  );
};

export default Footer;
