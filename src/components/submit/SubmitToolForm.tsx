import type { FormEvent } from 'react';
import { ToolDetailsFields } from './ToolDetailsFields';
import { CatMark, ListingPreview } from './views';
import {
  CompatibleAgentsSection,
  ContactFields,
  CoreFields,
  DetailsGrid,
  ErrorBanner,
  FormSection,
  HouseRules,
  ListingPlanSection,
  LogoField,
  McpSubtypeSection,
  ResourceTypeTabs,
  SubmitButton,
  TagsField,
} from './formSections';
import { useLocale } from '@/lib/i18n';
import {
  getResourceFlags,
  type ActiveTab,
  type CategoryOption,
  type PricingTier,
  type McpSubtype,
  type SubmitFormData,
} from './form';

type SubmitToolFormProps = {
  activeTab: ActiveTab;
  mcpSubtype: McpSubtype;
  data: SubmitFormData;
  loading: boolean;
  error: string;
  availableCategories: CategoryOption[];
  pricingTiers: PricingTier[];
  /** Signed-out visitor: form + preview are open, sign-in gates submit only. */
  requiresSignIn?: boolean;
  onSignIn?: () => void;
  onTabChange: (tab: ActiveTab) => void;
  onMcpSubtypeChange: (subtype: McpSubtype) => void;
  onChange: <K extends keyof SubmitFormData>(
    key: K,
    value: SubmitFormData[K]
  ) => void;
  onToggleAgent: (agent: string) => void;
  onSubmit: (e: FormEvent) => void;
};

/*
 * Field classes come from form.ts / ui/select (outside this reskin's scope),
 * so the Phase 1 black/amber skin is applied to form controls from here.
 * Descendant selectors outrank those single-class utilities.
 */
const FORM_SKIN = [
  '[&_label]:font-bold [&_label]:text-zinc-800 dark:[&_label]:text-zinc-200',
  '[&_input]:border-black/15 [&_input]:bg-white [&_input]:text-base [&_input]:text-zinc-950 [&_input]:placeholder:text-zinc-400',
  'dark:[&_input]:border-white/15 dark:[&_input]:bg-zinc-950/50 dark:[&_input]:text-zinc-50',
  'sm:[&_input]:text-sm',
  '[&_textarea]:border-black/15 [&_textarea]:bg-white [&_textarea]:text-base [&_textarea]:text-zinc-950 [&_textarea]:placeholder:text-zinc-400',
  'dark:[&_textarea]:border-white/15 dark:[&_textarea]:bg-zinc-950/50 dark:[&_textarea]:text-zinc-50',
  'sm:[&_textarea]:text-sm',
  '[&_input:focus]:border-amber-500 [&_input:focus]:ring-amber-500',
  '[&_textarea:focus]:border-amber-500 [&_textarea:focus]:ring-amber-500',
  '[&_button[aria-haspopup]]:border-black/15 [&_button[aria-haspopup]]:bg-white [&_button[aria-haspopup]]:text-zinc-950',
  'dark:[&_button[aria-haspopup]]:border-white/15 dark:[&_button[aria-haspopup]]:bg-zinc-950/50 dark:[&_button[aria-haspopup]]:text-zinc-50',
  '[&_button[aria-haspopup]:focus]:ring-amber-500',
  '[&_[role=option]]:text-zinc-900 dark:[&_[role=option]]:text-zinc-100',
  '[&_[role=option][data-focus]]:bg-amber-50 [&_[role=option][data-focus]]:text-zinc-950',
  'dark:[&_[role=option][data-focus]]:bg-amber-400/15 dark:[&_[role=option][data-focus]]:text-amber-100',
  '[&_[role=option]_svg]:text-amber-600 dark:[&_[role=option]_svg]:text-amber-300',
].join(' ');

export function SubmitToolForm({
  activeTab,
  mcpSubtype,
  data,
  loading,
  error,
  availableCategories,
  pricingTiers,
  requiresSignIn = false,
  onSignIn,
  onTabChange,
  onMcpSubtypeChange,
  onChange,
  onToggleAgent,
  onSubmit,
}: SubmitToolFormProps) {
  const { t } = useLocale();
  const flags = getResourceFlags(activeTab, mcpSubtype);

  return (
    <div className='mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8'>
      <div className='mb-8'>
        <p className='pixel-label mb-3 inline-flex items-center gap-2 rounded-[3px] bg-zinc-950 px-2.5 py-1 text-[11px] font-black text-amber-300 dark:bg-amber-400 dark:text-zinc-950'>
          <span aria-hidden='true' className='h-1.5 w-1.5 bg-amber-400 dark:bg-zinc-950' />
          {t('communityIndex')}
        </p>
        <h1 className='text-4xl font-black tracking-tight text-zinc-950 dark:text-zinc-50'>
          {t('submitResourceTitle')}
        </h1>
        <p className='mt-3 max-w-2xl leading-relaxed text-zinc-600 dark:text-zinc-400'>
          {t('submitLead')}
          {requiresSignIn && <> {t('submitNoAccountNote')}</>}
        </p>
        <p className='mt-3 max-w-2xl rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm leading-relaxed text-zinc-700 dark:border-amber-400/30 dark:bg-amber-400/10 dark:text-zinc-200'>
          <strong className='text-zinc-950 dark:text-zinc-50'>{t('prJoinTitle')}</strong>{' '}
          {t('prJoinText')}
        </p>
      </div>

      <div className='grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]'>
        {/* DOM-first so the preview leads on mobile; sidebar on desktop. */}
        <aside className='lg:sticky lg:top-24 lg:order-2'>
          <ListingPreview
            activeTab={activeTab}
            mcpSubtype={mcpSubtype}
            data={data}
            availableCategories={availableCategories}
          />
        </aside>

        <div className='overflow-hidden rounded-xl border border-black/10 bg-white shadow-[4px_4px_0_rgb(23_19_10/0.08)] dark:border-white/10 dark:bg-[#14120e] dark:shadow-[4px_4px_0_rgb(255_176_32/0.16)] lg:order-1'>
          <ResourceTypeTabs activeTab={activeTab} onChange={onTabChange} />

          <form onSubmit={onSubmit} className={`space-y-10 p-4 sm:p-6 ${FORM_SKIN}`}>
            <ErrorBanner message={error} />

            <FormSection number='01' title={t('submitSectionTool')}>
              <McpSubtypeSection
                isMcp={flags.isMcp}
                value={mcpSubtype}
                onChange={onMcpSubtypeChange}
              />
              <CoreFields data={data} flags={flags} onChange={onChange} />
            </FormSection>

            <FormSection number='02' title={t('submitSectionClass')}>
              <DetailsGrid
                data={data}
                flags={flags}
                availableCategories={availableCategories}
                pricingTiers={pricingTiers}
                onChange={onChange}
              />
              <CompatibleAgentsSection
                isSkill={flags.isSkill}
                selected={data.compatibleAgents}
                onToggle={onToggleAgent}
              />
              <TagsField
                value={data.tags}
                onChange={tags => onChange('tags', tags)}
              />
              <LogoField value={data.logo} onChange={onChange} />
              {flags.isTool && (
                <details className='rounded-lg border border-black/10 p-4 dark:border-white/10'>
                  <summary className='cursor-pointer font-bold text-zinc-950 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-500 dark:text-zinc-50'>
                    {t('optionalDetails')}
                  </summary>
                  <div className='mt-4'>
                    <ToolDetailsFields data={data} onChange={onChange} />
                  </div>
                </details>
              )}
            </FormSection>

            <FormSection number='03' title={t('submitSectionContact')}>
              <ContactFields data={data} onChange={onChange} />
            </FormSection>

            {!flags.isSkill && (
              <FormSection number='04' title={t('submitSectionPlan')}>
                <ListingPlanSection data={data} onChange={onChange} />
                <HouseRules />
              </FormSection>
            )}

            {requiresSignIn && (
              <div className='flex gap-3 rounded-lg border border-amber-300 bg-amber-50 p-4 dark:border-amber-400/30 dark:bg-amber-400/10'>
                <CatMark className='h-9 w-9' />
                <div className='min-w-0 text-sm leading-relaxed text-zinc-700 dark:text-zinc-200'>
                  <p className='font-bold text-zinc-950 dark:text-zinc-50'>
                    {t('signInToSubmitStep')}
                  </p>
                  <p className='mt-1'>
                    {t('signInSubmitWhy')}
                  </p>
                  {onSignIn && (
                    <button
                      type='button'
                      onClick={onSignIn}
                      className='mt-2 font-bold text-amber-700 underline underline-offset-4 hover:text-amber-800 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-500 dark:text-amber-300 dark:hover:text-amber-200'
                    >
                      {t('signInNowInstead')}
                    </button>
                  )}
                </div>
              </div>
            )}

            <SubmitButton loading={loading} requiresSignIn={requiresSignIn} />
          </form>
        </div>
      </div>
    </div>
  );
}
