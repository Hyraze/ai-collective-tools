import { useState, type ReactNode } from 'react';
import { BadgeCheck, Check, Code, Copy, Loader2, Puzzle, Terminal, Wrench } from 'lucide-react';
import { Select } from '../ui/select';
import { CategoryPicker } from './CategoryPicker';
import {
  AGENTS,
  FIELD_INPUT_CLASS,
  INSTALL_INPUT_CLASS,
  LABEL_CLASS,
  LOCATION_OPTIONS,
  pricingOptions,
  type PricingTier,
  SELECT_BUTTON_CLASS,
  SKILL_CATEGORIES,
  namePlaceholder,
  type ActiveTab,
  type CategoryOption,
  type ListingPlan,
  type PublishPath,
  type McpSubtype,
  type ResourceFlags,
  type SubmitFormData,
} from './form';
import { useLocale } from '@/lib/i18n';
import { genericBadgeHtml, genericBadgePath } from '@/lib/badge';
// @ts-ignore shared plain-JS module
import { translateCategory, translatePricing } from '../../../ssr/i18n.mjs';


const TABS: {
  id: ActiveTab;
  labelKey: string;
  icon: typeof Wrench;
}[] = [
  { id: 'tool', labelKey: 'tabAiTool', icon: Wrench },
  { id: 'mcp', labelKey: 'tabMcpResource', icon: Code },
  { id: 'skill', labelKey: 'tabAgentSkill', icon: Puzzle },
];

function tabClass(isActive: boolean): string {
  const base =
    'flex-1 px-2 py-3.5 text-center text-sm font-bold flex items-center justify-center gap-1.5 transition-colors focus:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-amber-500 sm:gap-2 sm:text-base';
  if (isActive) {
    return `${base} bg-zinc-950 text-amber-300 dark:bg-amber-400 dark:text-zinc-950`;
  }
  return `${base} text-zinc-500 hover:bg-amber-50 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-amber-400/10 dark:hover:text-zinc-50`;
}

function subtypeClass(isActive: boolean): string {
  const base =
    'flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-md text-sm font-bold transition-colors focus:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-500';
  if (isActive) {
    return `${base} bg-zinc-950 text-amber-300 dark:bg-amber-400 dark:text-zinc-950`;
  }
  return `${base} text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-50`;
}

function agentClass(isSelected: boolean): string {
  const base =
    'px-3 py-1.5 rounded-full border text-xs font-bold transition-colors focus:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-500';
  if (isSelected) {
    return `${base} border-zinc-950 bg-zinc-950 text-amber-300 dark:border-amber-400 dark:bg-amber-400 dark:text-zinc-950`;
  }
  return `${base} border-black/15 bg-white text-zinc-600 hover:border-amber-500 hover:text-zinc-950 dark:border-white/15 dark:bg-transparent dark:text-zinc-400 dark:hover:text-zinc-50`;
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <label className={LABEL_CLASS}>{label}</label>
      {children}
    </div>
  );
}

export function ResourceTypeTabs({
  activeTab,
  onChange,
}: {
  activeTab: ActiveTab;
  onChange: (tab: ActiveTab) => void;
}) {
  const { t } = useLocale();
  return (
    <div className='flex border-b border-black/10 dark:border-white/10'>
      {TABS.map(tab => {
        const Icon = tab.icon;
        return (
          <button
            key={tab.id}
            type='button'
            aria-pressed={activeTab === tab.id}
            onClick={() => onChange(tab.id)}
            className={tabClass(activeTab === tab.id)}
          >
            <Icon className='hidden h-5 w-5 shrink-0 min-[420px]:block' aria-hidden='true' />
            {t(tab.labelKey)}
          </button>
        );
      })}
    </div>
  );
}

export function ErrorBanner({ message }: { message: string }) {
  if (!message) return null;

  return (
    <div
      role='alert'
      className='rounded-lg border border-red-300 bg-red-50 p-4 text-sm font-medium text-red-700 dark:border-red-400/40 dark:bg-red-400/10 dark:text-red-300'
    >
      {message}
    </div>
  );
}

export function McpSubtypeSection({
  isMcp,
  value,
  onChange,
}: {
  isMcp: boolean;
  value: McpSubtype;
  onChange: (subtype: McpSubtype) => void;
}) {
  const { t } = useLocale();
  if (!isMcp) return null;

  return (
    <div>
      <label className={LABEL_CLASS}>{t('resourceType')}</label>
      <div className='relative inline-flex w-full rounded-lg border border-black/10 bg-amber-50/60 p-1 dark:border-white/10 dark:bg-zinc-950/50'>
        <button
          type='button'
          onClick={() => onChange('server')}
          className={subtypeClass(value === 'server')}
        >
          <Code className='h-4 w-4' />
          {t('mcpServer')}
        </button>
        <button
          type='button'
          onClick={() => onChange('client')}
          className={subtypeClass(value === 'client')}
        >
          <Terminal className='h-4 w-4' />
          {t('mcpClient')}
        </button>
      </div>
      <p className='mt-1.5 text-xs text-zinc-500 dark:text-zinc-400'>
        {t(value === 'server' ? 'mcpServerHelp' : 'mcpClientHelp')}
      </p>
    </div>
  );
}

type FieldChange = <K extends keyof SubmitFormData>(
  key: K,
  value: SubmitFormData[K]
) => void;

function AuthorField({
  isSkill,
  value,
  onChange,
}: {
  isSkill: boolean;
  value: string;
  onChange: FieldChange;
}) {
  const { t } = useLocale();
  if (!isSkill) return null;

  return (
    <Field label={t('submitAuthor')}>
      <input
        type='text'
        required
        value={value}
        onChange={e => onChange('author', e.target.value)}
        className={FIELD_INPUT_CLASS}
        placeholder={t('submitAuthorPlaceholder')}
      />
    </Field>
  );
}

function InstallCommandField({
  isSkill,
  value,
  onChange,
}: {
  isSkill: boolean;
  value: string;
  onChange: FieldChange;
}) {
  const { t } = useLocale();
  if (!isSkill) return null;

  return (
    <Field label={t('installCommand')}>
      <input
        type='text'
        required
        value={value}
        onChange={e => onChange('installCommand', e.target.value)}
        placeholder='e.g. git clone https://github.com/user/repo.git ~/.claude/skills/'
        className={INSTALL_INPUT_CLASS}
      />
    </Field>
  );
}

export function CoreFields({
  data,
  flags,
  onChange,
}: {
  data: SubmitFormData;
  flags: ResourceFlags;
  onChange: FieldChange;
}) {
  const { t } = useLocale();
  return (
    <>
      <Field label={t('submitName')}>
        <input
          type='text'
          required
          value={data.name}
          onChange={e => onChange('name', e.target.value)}
          className={FIELD_INPUT_CLASS}
          placeholder={t('egExample', { name: namePlaceholder(flags) })}
        />
      </Field>

      <Field label={t(flags.isMcpServer || flags.isSkill ? 'repositoryUrl' : flags.isMcpClient ? 'downloadRepoUrl' : 'websiteUrl')}>
        <input
          type='url'
          required
          value={data.url}
          onChange={e => onChange('url', e.target.value)}
          className={FIELD_INPUT_CLASS}
          placeholder='https://...'
        />
      </Field>

      <div>
        <Field label={t('submitTagline')}>
          <input
            type='text'
            required
            maxLength={90}
            value={data.tagline}
            onChange={e => onChange('tagline', e.target.value)}
            className={FIELD_INPUT_CLASS}
            placeholder={t('submitTaglinePlaceholder')}
          />
        </Field>
        <p className='mt-1.5 text-xs text-zinc-500 dark:text-zinc-400'>{t('submitTaglineHelp')}</p>
      </div>

      <Field label={t('submitDescription')}>
        <textarea
          required
          value={data.description}
          onChange={e => onChange('description', e.target.value)}
          rows={4}
          className={FIELD_INPUT_CLASS}
          placeholder={t('submitDescriptionPlaceholder')}
        />
      </Field>

      <AuthorField
        isSkill={flags.isSkill}
        value={data.author}
        onChange={onChange}
      />

      <InstallCommandField
        isSkill={flags.isSkill}
        value={data.installCommand}
        onChange={onChange}
      />
    </>
  );
}

function SkillCategoryField({
  isSkill,
  value,
  onChange,
}: {
  isSkill: boolean;
  value: string;
  onChange: FieldChange;
}) {
  const { locale, t } = useLocale();
  if (!isSkill) return null;

  return (
    <Field label={t('categoryLabel')}>
      <Select
        value={value}
        onChange={val => onChange('skillCategory', val)}
        options={SKILL_CATEGORIES.map(c => ({
          value: c.value,
          label: translateCategory(locale, c.label),
        }))}
        buttonClassName={SELECT_BUTTON_CLASS}
      />
    </Field>
  );
}

function LocationField({
  isMcp,
  value,
  onChange,
}: {
  isMcp: boolean;
  value: string;
  onChange: FieldChange;
}) {
  const { t } = useLocale();
  if (!isMcp) return null;

  return (
    <Field label={t('submitLocation')}>
      <Select
        value={value}
        onChange={val => onChange('location', val)}
        options={LOCATION_OPTIONS.map(o => ({ ...o, label: t(o.value === 'Remote' ? 'locationRemote' : 'locationLocal') }))}
        buttonClassName={SELECT_BUTTON_CLASS}
      />
    </Field>
  );
}

function PricingField({
  isTool,
  value,
  tiers,
  onChange,
}: {
  isTool: boolean;
  value: string;
  tiers: PricingTier[];
  onChange: FieldChange;
}) {
  const { locale, t } = useLocale();
  if (!isTool) return null;

  return (
    <Field label={t('pricingRequired')}>
      <Select
        value={value}
        onChange={val => onChange('pricing', val)}
        options={pricingOptions(tiers).map(o => ({ ...o, label: o.value === '' ? t('selectPricing') : translatePricing(locale, o.label) }))}
        placeholder={t('selectPricing')}
        buttonClassName={SELECT_BUTTON_CLASS}
      />
    </Field>
  );
}

function CategoriesField({
  isSkill,
  selectedIds,
  available,
  onChange,
}: {
  isSkill: boolean;
  selectedIds: string[];
  available: CategoryOption[];
  onChange: FieldChange;
}) {
  if (isSkill) return null;

  return (
    <CategoryPicker
      required
      selectedIds={selectedIds}
      available={available}
      onChange={categories => onChange('categories', categories)}
    />
  );
}

export function DetailsGrid({
  data,
  flags,
  availableCategories,
  pricingTiers,
  onChange,
}: {
  data: SubmitFormData;
  flags: ResourceFlags;
  availableCategories: CategoryOption[];
  pricingTiers: PricingTier[];
  onChange: FieldChange;
}) {
  return (
    <div className='grid grid-cols-1 md:grid-cols-2 gap-6'>
      <CategoriesField
        isSkill={flags.isSkill}
        selectedIds={data.categories}
        available={availableCategories}
        onChange={onChange}
      />
      <SkillCategoryField
        isSkill={flags.isSkill}
        value={data.skillCategory}
        onChange={onChange}
      />
      <LocationField
        isMcp={flags.isMcp}
        value={data.location}
        onChange={onChange}
      />
      <PricingField
        isTool={flags.isTool}
        value={data.pricing}
        tiers={pricingTiers}
        onChange={onChange}
      />
    </div>
  );
}

export function CompatibleAgentsSection({
  isSkill,
  selected,
  onToggle,
}: {
  isSkill: boolean;
  selected: string[];
  onToggle: (agent: string) => void;
}) {
  const { t } = useLocale();
  if (!isSkill) return null;

  return (
    <div>
      <label className={LABEL_CLASS}>{t('compatibleAgents')}</label>
      <div className='flex flex-wrap gap-2'>
        {AGENTS.map(agent => (
          <button
            type='button'
            key={agent}
            aria-pressed={selected.includes(agent)}
            onClick={() => onToggle(agent)}
            className={agentClass(selected.includes(agent))}
          >
            {agent}
          </button>
        ))}
      </div>
    </div>
  );
}

export function TagsField({
  value,
  onChange,
}: {
  value: string;
  onChange: (tags: string) => void;
}) {
  const { t } = useLocale();
  return (
    <Field label={t('submitTags')}>
      <input
        type='text'
        value={value}
        onChange={e => onChange(e.target.value)}
        className={FIELD_INPUT_CLASS}
        placeholder={t('submitTagsPlaceholder')}
      />
    </Field>
  );
}

export function FormSection({
  number,
  title,
  children,
}: {
  number: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <fieldset className='space-y-5'>
      <legend className='float-left mb-4 flex w-full items-center gap-3'>
        <span aria-hidden='true' className='rounded-[3px] bg-zinc-950 px-2 py-1 font-mono text-xs font-black text-amber-300 dark:bg-amber-400 dark:text-zinc-950'>
          {number}
        </span>
        <span className='text-lg font-black tracking-tight text-zinc-950 dark:text-zinc-50'>{title}</span>
      </legend>
      <div className='clear-both space-y-5'>{children}</div>
    </fieldset>
  );
}

export function LogoField({
  value,
  onChange,
}: {
  value: string;
  onChange: FieldChange;
}) {
  const { t } = useLocale();
  return (
    <div>
      <Field label={t('submitLogo')}>
        <input
          type='url'
          value={value}
          onChange={e => onChange('logo', e.target.value)}
          className={FIELD_INPUT_CLASS}
          placeholder='https://example.com/logo.png'
        />
      </Field>
      <p className='mt-1.5 text-xs text-zinc-500 dark:text-zinc-400'>{t('submitLogoHelp')}</p>
    </div>
  );
}

export function ContactFields({
  data,
  onChange,
}: {
  data: SubmitFormData;
  onChange: FieldChange;
}) {
  const { t } = useLocale();
  return (
    <>
      <div className='grid grid-cols-1 gap-5 sm:grid-cols-2'>
        <Field label={t('submitContactName')}>
          <input
            type='text'
            autoComplete='name'
            value={data.contactName}
            onChange={e => onChange('contactName', e.target.value)}
            className={FIELD_INPUT_CLASS}
            placeholder={t('submitAuthorPlaceholder')}
          />
        </Field>
        <Field label={t('submitContactEmail')}>
          <input
            type='email'
            required
            autoComplete='email'
            value={data.contactEmail}
            onChange={e => onChange('contactEmail', e.target.value)}
            className={FIELD_INPUT_CLASS}
            placeholder='you@example.com'
          />
        </Field>
      </div>
      <p className='text-xs text-zinc-500 dark:text-zinc-400'>{t('submitContactHelp')}</p>
    </>
  );
}

function radioCardClass(selected: boolean): string {
  const base =
    'flex cursor-pointer items-start gap-3 rounded-lg border p-4 transition-colors focus-within:ring-2 focus-within:ring-amber-500';
  return selected
    ? `${base} border-amber-500 bg-amber-50 dark:border-amber-400 dark:bg-amber-400/10`
    : `${base} border-black/15 bg-white hover:border-amber-500 dark:border-white/15 dark:bg-transparent`;
}

function RadioCard({
  name,
  checked,
  title,
  text,
  onSelect,
  badge,
}: {
  name: string;
  checked: boolean;
  title: string;
  text: string;
  onSelect: () => void;
  badge?: ReactNode;
}) {
  return (
    <label className={radioCardClass(checked)}>
      <input
        type='radio'
        name={name}
        checked={checked}
        onChange={onSelect}
        className='mt-1 h-4 w-4 shrink-0 accent-amber-500'
      />
      <span className='min-w-0'>
        <span className='flex flex-wrap items-center gap-1.5 font-bold text-zinc-950 dark:text-zinc-50'>
          {title}
          {badge}
        </span>
        <span className='mt-1 block text-sm leading-relaxed text-zinc-600 dark:text-zinc-400'>{text}</span>
      </span>
    </label>
  );
}

const PLANS: { id: ListingPlan; titleKey: string; textKey: string }[] = [
  { id: 'free', titleKey: 'planFree', textKey: 'planFreeText' },
  { id: 'homepage', titleKey: 'planHomepage', textKey: 'planHomepageText' },
  { id: 'pinned', titleKey: 'planPinned', textKey: 'planPinnedText' },
];

export function ListingPlanSection({
  data,
  onChange,
}: {
  data: SubmitFormData;
  onChange: FieldChange;
}) {
  const { t } = useLocale();
  const paths: { id: PublishPath; titleKey: string; textKey: string }[] = [
    { id: 'manual', titleKey: 'publishManual', textKey: 'publishManualText' },
    { id: 'badge', titleKey: 'publishBadge', textKey: 'publishBadgeText' },
  ];
  return (
    <>
      <div className='grid grid-cols-1 gap-3 sm:grid-cols-3' role='radiogroup' aria-label={t('submitSectionPlan')}>
        {PLANS.map(plan => (
          <RadioCard
            key={plan.id}
            name='listing-plan'
            checked={data.listingPlan === plan.id}
            title={t(plan.titleKey)}
            text={t(plan.textKey)}
            onSelect={() => onChange('listingPlan', plan.id)}
          />
        ))}
      </div>
      <p className='text-xs leading-relaxed text-zinc-500 dark:text-zinc-400'>{t('planNote')}</p>

      <div className='grid grid-cols-1 gap-3 sm:grid-cols-2' role='radiogroup' aria-label={t('publishManual')}>
        {paths.map(path => (
          <RadioCard
            key={path.id}
            name='publish-path'
            checked={data.publishPath === path.id}
            title={t(path.titleKey)}
            text={t(path.textKey)}
            onSelect={() => onChange('publishPath', path.id)}
            badge={
              path.id === 'badge' ? (
                <BadgeCheck aria-hidden='true' className='h-5 w-5 fill-sky-500 text-white' />
              ) : undefined
            }
          />
        ))}
      </div>

      {data.publishPath === 'badge' && <BadgeVerifyPanel />}
    </>
  );
}

export function BadgeVerifyPanel() {
  const { t } = useLocale();
  const [copied, setCopied] = useState(false);
  const snippet = genericBadgeHtml('dark');
  return (
    <div className='space-y-3 rounded-lg border border-black/10 bg-[#fbf8ef] p-4 dark:border-white/10 dark:bg-zinc-950/50'>
      <p className='font-bold text-zinc-950 dark:text-zinc-50'>{t('badgePreviewTitle')}</p>
      <div className='flex justify-center rounded-lg bg-zinc-950 p-4'>
        <img src={genericBadgePath('dark')} alt='Featured on Collective AI Tools' width={280} height={64} className='max-w-full' />
      </div>
      <p className='text-sm leading-relaxed text-zinc-600 dark:text-zinc-300'>{t('badgeSteps')}</p>
      <textarea
        aria-label={t('badgeCopyHtml')}
        readOnly
        rows={3}
        value={snippet}
        onFocus={e => e.target.select()}
        className='w-full rounded-md border border-black/15 bg-white p-2 font-mono text-xs text-zinc-800 focus-visible:outline-2 focus-visible:outline-amber-500 dark:border-white/15 dark:bg-[#100e0a] dark:text-zinc-200'
      />
      <button
        type='button'
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(snippet);
            setCopied(true);
          } catch {
            setCopied(false);
          }
        }}
        className='inline-flex items-center gap-2 rounded-md bg-zinc-950 px-4 py-2 text-sm font-bold text-amber-300 transition-colors hover:bg-zinc-800 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-500 dark:bg-amber-400 dark:text-zinc-950 dark:hover:bg-amber-300'
      >
        {copied ? <Check aria-hidden='true' className='h-4 w-4' /> : <Copy aria-hidden='true' className='h-4 w-4' />}
        {t('badgeCopyHtml')}
      </button>
      <p role='status' className='text-sm text-zinc-600 dark:text-zinc-400'>
        {copied ? t('badgeCopied') : t('badgeSwapNote')}
      </p>
    </div>
  );
}

export function HouseRules() {
  const { t } = useLocale();
  return (
    <div className='rounded-lg border border-black/10 bg-[#fbf8ef] p-4 dark:border-white/10 dark:bg-zinc-950/50'>
      <p className='font-bold text-zinc-950 dark:text-zinc-50'>{t('houseRules')}</p>
      <ul className='mt-2 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-zinc-600 marker:text-amber-500 dark:text-zinc-300'>
        {[1, 2, 3, 4, 5].map(n => (
          <li key={n}>{t(`houseRule${n}`)}</li>
        ))}
      </ul>
    </div>
  );
}


export function SubmitButton({
  loading,
  requiresSignIn = false,
}: {
  loading: boolean;
  requiresSignIn?: boolean;
}) {
  const { t } = useLocale();
  return (
    <div className='pt-2'>
      <button
        type='submit'
        disabled={loading}
        className='flex w-full items-center justify-center gap-2 rounded-md bg-zinc-950 px-6 py-3 font-bold text-amber-300 shadow-[3px_3px_0_#ffb020] transition-transform hover:-translate-y-px focus:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2 disabled:opacity-50 dark:bg-amber-400 dark:text-zinc-950 dark:shadow-[3px_3px_0_rgb(255_255_255/0.35)]'
      >
        {loading ? (
          <Loader2 className='h-5 w-5 animate-spin' aria-hidden='true' />
        ) : requiresSignIn ? (
          t('signInToSubmit')
        ) : (
          t('submitResource')
        )}
      </button>
    </div>
  );
}
