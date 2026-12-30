import { BadgeCheck } from 'lucide-react';
import { useLocale } from '@/lib/i18n';

/**
 * Blue tick: the maker proved ownership by placing the Collective badge
 * live on their own site (badge-verify publish path). Distinct from the
 * amber official/curated mark — sponsorship never buys this.
 */
export function isBadgeVerified(record: unknown): boolean {
  if (!record || typeof record !== 'object') return false;
  const r = record as Record<string, unknown>;
  return (
    r.badgeVerified === true ||
    r.verified === true ||
    r.isVerified === true ||
    (typeof r.verifiedAt === 'string' && r.verifiedAt.length > 0) ||
    (typeof r.badgeVerifiedAt === 'string' && r.badgeVerifiedAt.length > 0)
  );
}

export function VerifiedTick({ className = 'h-4 w-4' }: { className?: string }) {
  const { t } = useLocale();
  const label = t('badgeVerified');
  return (
    <span
      className='inline-flex shrink-0 items-center'
      title={label}
      data-testid='verified-tick'
    >
      <BadgeCheck aria-hidden='true' className={`${className} fill-sky-500 text-white`} />
      <span className='sr-only'>{label}</span>
    </span>
  );
}
