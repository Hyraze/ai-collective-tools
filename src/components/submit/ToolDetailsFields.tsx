import { FIELD_INPUT_CLASS, LABEL_CLASS, type SubmitFormData } from './form';
import { useLocale } from '@/lib/i18n';

export const TOOL_DETAIL_LISTS = [
  {
    key: 'useCases',
    label: 'Ideal use cases',
    placeholder: 'Who is this for, and what can they accomplish?',
  },
  {
    key: 'limitations',
    label: 'Known limitations',
    placeholder:
      'Limits, prerequisites, or situations where it is not suitable',
  },
  {
    key: 'examples',
    label: 'Usage examples',
    placeholder: 'A concrete task, input, and expected result',
  },
  {
    key: 'alternatives',
    label: 'Suggested alternatives',
    placeholder: 'Names of tools that solve a similar problem',
  },
] as const;

export function ToolDetailsFields({
  data,
  onChange,
}: {
  data: SubmitFormData;
  onChange: <K extends keyof SubmitFormData>(
    key: K,
    value: SubmitFormData[K]
  ) => void;
}) {
  const { t } = useLocale();
  // TOOL_DETAIL_LISTS keeps its English label/placeholder for the admin
  // screens that also consume it; the submit form renders via t().
  const detailText: Record<string, [string, string]> = {
    useCases: [t('submitUseCases'), t('submitUseCasesPlaceholder')],
    limitations: [t('submitLimitations'), t('submitLimitationsPlaceholder')],
    examples: [t('submitExamples'), t('submitExamplesPlaceholder')],
    alternatives: [t('submitAlternatives'), t('submitAlternativesPlaceholder')],
  };
  return (
    <fieldset className='space-y-5 border-t border-black/10 pt-5 dark:border-white/10'>
      <legend className='px-2 text-lg font-black tracking-tight text-zinc-950 dark:text-zinc-50'>
        {t('toolDetails')}
      </legend>
      <p className='text-sm leading-relaxed text-zinc-600 dark:text-zinc-400'>
        {t('toolDetailsHelp')}
      </p>
      {TOOL_DETAIL_LISTS.map(field => (
        <div key={field.key}>
          <label htmlFor={`tool-${field.key}`} className={LABEL_CLASS}>
            {detailText[field.key][0]}
          </label>
          <textarea
            id={`tool-${field.key}`}
            rows={3}
            value={data[field.key]}
            onChange={event => onChange(field.key, event.target.value)}
            className={FIELD_INPUT_CLASS}
            placeholder={detailText[field.key][1]}
          />
        </div>
      ))}
      <div>
        <label htmlFor='tool-pricing-details' className={LABEL_CLASS}>
          {t('pricingDetails')}
        </label>
        <textarea
          id='tool-pricing-details'
          rows={3}
          maxLength={3000}
          value={data.pricingDetails}
          onChange={event => onChange('pricingDetails', event.target.value)}
          className={FIELD_INPUT_CLASS}
          placeholder={t('pricingDetailsPlaceholder')}
        />
      </div>
      <div>
        <label htmlFor='tool-pricing-url' className={LABEL_CLASS}>
          {t('pricingSourceUrl')}
        </label>
        <input
          id='tool-pricing-url'
          type='url'
          required={!!data.pricingCheckedAt}
          value={data.pricingUrl}
          onChange={event => onChange('pricingUrl', event.target.value)}
          className={FIELD_INPUT_CLASS}
          placeholder='https://example.com/pricing'
        />
      </div>
      <div>
        <label htmlFor='tool-pricing-date' className={LABEL_CLASS}>
          {t('pricingCheckedDate')}
        </label>
        <input
          id='tool-pricing-date'
          type='date'
          value={data.pricingCheckedAt}
          onChange={event => onChange('pricingCheckedAt', event.target.value)}
          className={FIELD_INPUT_CLASS}
        />
        <p className='mt-1.5 text-xs text-zinc-500 dark:text-zinc-400'>
          {t('pricingCheckedDateHelp')}
        </p>
      </div>
    </fieldset>
  );
}
