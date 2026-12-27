import { Link } from 'react-router-dom';
import { Bookmark } from 'lucide-react';
import { useFavoritesStatus } from '@/hooks/useFavorites';
import { favoriteEntries } from '@/lib/favoritesStore';
import CollectionPanel from './CollectionPanel';
import { useLocale } from '../lib/i18n';

export default function SavedFavorites() {
  const { t } = useLocale();
  const { favorites, account, accountId, loaded, error, canSave, toggle } =
    useFavoritesStatus();
  return (
    <section aria-labelledby='saved-favorites-heading' className='space-y-5'>
      <div>
        <p className='font-mono text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300'>
          {t('yourLibrary')}
        </p>
        <h2
          id='saved-favorites-heading'
          className='mt-1 flex items-center gap-2 text-2xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50'
        >
          <Bookmark
            aria-hidden='true'
            className='h-6 w-6 shrink-0 fill-amber-400 text-amber-500'
          />
          {t('savedFavorites')}
        </h2>
        <p className='mt-2 text-sm text-zinc-600 dark:text-zinc-400'>
          {account ? (
            t('favoritesSynced')
          ) : (
            <>
              {t('savedInBrowser')}{' '}
              <Link
                className='font-semibold text-amber-700 underline decoration-amber-500/60 underline-offset-2 hover:text-amber-800 dark:text-amber-300 dark:hover:text-amber-200'
                to='/login'
              >
                {t('signIn')}
              </Link>{' '}
              {t('keepWithAccount')}
            </>
          )}
        </p>
      </div>
      {!loaded ? (
        <p role='status' className='text-zinc-600 dark:text-zinc-400'>
          {error
            ? t('favoritesLoadError')
            : t('loadingFavorites')}
        </p>
      ) : (
        <CollectionPanel
          key={accountId || 'guest'}
          accountId={accountId}
          favorites={favoriteEntries(favorites)}
          canSave={canSave}
          toggle={toggle}
        />
      )}
    </section>
  );
}
