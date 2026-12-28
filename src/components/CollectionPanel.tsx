import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, Folder, ArrowRight } from 'lucide-react';
import { useCollections } from '@/hooks/useCollections';
import type { FavoriteEntry } from '@/lib/favoritesStore';
import { useLocale } from '../lib/i18n';

const control =
  'rounded-md border border-black/15 bg-white px-3 py-2 text-sm font-medium text-zinc-900 transition-colors placeholder:text-zinc-400 hover:border-amber-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 disabled:opacity-50 dark:border-white/15 dark:bg-[#14120e] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:hover:border-amber-400/60';
const primaryControl =
  'rounded-md bg-amber-400 px-4 py-2 text-sm font-bold text-zinc-950 shadow-[3px_3px_0_rgb(23_19_10/0.9)] transition-colors hover:bg-amber-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 disabled:opacity-50 disabled:shadow-none dark:shadow-[3px_3px_0_rgb(255_176_32/0.35)]';
const pressedControl =
  'aria-pressed:border-amber-500 aria-pressed:bg-amber-100 aria-pressed:text-amber-900 dark:aria-pressed:border-amber-400/60 dark:aria-pressed:bg-amber-400/15 dark:aria-pressed:text-amber-200';
const labelKeys = {
  tool: 'labelTool',
  mcp: 'typeMcpServer',
  prompt: 'labelPrompt',
  skill: 'labelSkill',
  repo: 'labelRepository',
} as const;
type Props = {
  accountId?: string;
  favorites: FavoriteEntry[];
  canSave: boolean;
  toggle: (type: FavoriteEntry['type'], key: string) => void;
};

export default function CollectionPanel({
  accountId,
  favorites,
  canSave,
  toggle,
}: Props) {
  const { t } = useLocale();
  const store = useCollections(accountId);
  const [selectedId, setSelectedId] = useState('');
  const [name, setName] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmShare, setConfirmShare] = useState(false);
  const [copyMessage, setCopyMessage] = useState('');
  const selected = store.collections.find(item => item.id === selectedId);
  const entries = selected ? selected.entries : favorites;
  const disabled = store.busy || !store.loaded;
  const url = selected?.shareToken
    ? `${window.location.origin}/collections/shared/${selected.shareToken}`
    : '';
  const choose = (id: string) => {
    setSelectedId(id);
    setConfirmDelete(false);
    setConfirmShare(false);
    setCopyMessage('');
  };

  return (
    <div className='space-y-5'>
      <div className='rounded-lg border border-black/10 bg-white p-5 dark:border-white/10 dark:bg-[#14120e]'>
        <h3 className='flex items-center gap-2 font-bold tracking-tight text-zinc-950 dark:text-zinc-50'>
          <Folder aria-hidden='true' className='h-5 w-5 text-amber-600 dark:text-amber-400' /> {t('collections')}
        </h3>
        <p className='mt-1 text-sm text-zinc-600 dark:text-zinc-400'>
          {t('collectionsLead')}
        </p>
        <form
          className='mt-4 flex flex-wrap items-end gap-2'
          onSubmit={async event => {
            event.preventDefault();
            if (await store.create(name.trim())) setName('');
          }}
        >
          <label className='w-full min-w-0 text-sm text-zinc-700 sm:flex-1 dark:text-zinc-300'>
            {t('collectionName')}
            <input
              value={name}
              onChange={event => setName(event.target.value)}
              required
              maxLength={80}
              placeholder={t('collectionNamePlaceholder')}
              className={`${control} mt-1 block w-full`}
            />
          </label>
          <button
            className={primaryControl}
            disabled={disabled || !name.trim()}
            type='submit'
          >
            {t('createCollection')}
          </button>
        </form>
      </div>
      {store.error && (
        <div
          role='alert'
          className='rounded-lg border border-red-300 bg-red-50 p-4 text-sm text-red-700 dark:border-red-400/40 dark:bg-red-400/10 dark:text-red-300'
        >
          {store.error}{' '}
          <button className={`${control} ml-2`} onClick={store.retry}>
            {t('retryCollections')}
          </button>
        </div>
      )}
      {store.busy && (
        <p role='status' className='text-sm text-zinc-600 dark:text-zinc-400'>
          {t('syncingCollections')}
        </p>
      )}
      <nav aria-label={t('yourCollections')} className='flex flex-wrap gap-2'>
        <button
          className={`${control} ${pressedControl}`}
          aria-pressed={!selected}
          onClick={() => choose('')}
        >
          {t('allSaved', { count: String(favorites.length) })}
        </button>
        {store.collections.map(collection => (
          <button
            key={collection.id}
            className={`${control} ${pressedControl} max-w-full break-words text-left`}
            aria-pressed={selected?.id === collection.id}
            onClick={() => choose(collection.id)}
          >
            {collection.name} ({collection.entries.length})
          </button>
        ))}
      </nav>
      {selected && (
        <div className='space-y-3 rounded-lg border border-black/10 bg-white p-4 dark:border-white/10 dark:bg-[#14120e]'>
          <form
            key={`${selected.id}:${selected.name}`}
            className='flex flex-wrap items-end gap-2'
            onSubmit={async event => {
              event.preventDefault();
              const form = event.currentTarget;
              const value = String(new FormData(form).get('name') || '').trim();
              if (value) await store.change(selected.id, { name: value });
            }}
          >
            <label className='w-full min-w-0 text-sm text-zinc-700 sm:flex-1 dark:text-zinc-300'>
              {t('renameCollection')}
              <input
                name='name'
                defaultValue={selected.name}
                maxLength={80}
                required
                className={`${control} mt-1 block w-full`}
              />
            </label>
            <button type='submit' disabled={disabled} className={control}>
              {t('saveName')}
            </button>
            <button
              type='button'
              disabled={disabled}
              className={control}
              onClick={() => setConfirmDelete(true)}
            >
              {t('deleteCollection')}
            </button>
          </form>
          {confirmDelete && (
            <div
              role='group'
              aria-label={t('confirmCollectionDeletion')}
              className='space-y-2 text-sm text-zinc-700 dark:text-zinc-300'
            >
              <p>
                {t('deleteCollectionConfirm', { name: selected.name })}
              </p>
              <button
                disabled={disabled}
                className={control}
                onClick={async () => {
                  if (await store.remove(selected.id)) choose('');
                }}
              >
                {t('deleteLabel')}
              </button>{' '}
              <button
                className={control}
                onClick={() => setConfirmDelete(false)}
              >
                {t('cancel')}
              </button>
            </div>
          )}
          {!accountId ? (
            <p className='text-sm text-zinc-600 dark:text-zinc-400'>
              <Link
                to='/login'
                className='font-semibold text-amber-700 underline decoration-amber-500/60 underline-offset-2 hover:text-amber-800 dark:text-amber-300 dark:hover:text-amber-200'
              >
                {t('signInToShare')}
              </Link>{' '}
              {t('shareCollectionRest')}
            </p>
          ) : selected.shareToken ? (
            <div className='space-y-2'>
              <p className='text-sm text-zinc-600 dark:text-zinc-400'>
                {t('anyoneWithLink')}
              </p>
              <label className='block text-sm text-zinc-700 dark:text-zinc-300'>
                {t('publicCollectionLink')}
                <input
                  readOnly
                  value={url}
                  onFocus={event => event.target.select()}
                  className={`${control} mt-1 w-full`}
                />
              </label>
              <div className='flex flex-wrap gap-2'>
                <button
                  className={control}
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(url);
                      setCopyMessage(t('linkCopied'));
                    } catch {
                      setCopyMessage(t('selectCopyLink'));
                    }
                  }}
                >
                  {t('copyLink')}
                </button>
                <Link
                  className={control}
                  to={`/collections/shared/${selected.shareToken}`}
                >
                  {t('previewPublicPage')}
                </Link>
                <button
                  disabled={disabled}
                  className={control}
                  onClick={() => {
                    void store.change(selected.id, { public: false });
                  }}
                >
                  {t('revokePublicLink')}
                </button>
              </div>
              {copyMessage && (
                <p
                  role='status'
                  className='text-sm text-zinc-600 dark:text-zinc-400'
                >
                  {copyMessage}
                </p>
              )}
            </div>
          ) : (
            <div className='space-y-2'>
              <p className='text-sm text-zinc-600 dark:text-zinc-400'>
                {t('privateCollection')}
              </p>
              {!confirmShare ? (
                <button
                  disabled={disabled}
                  className={control}
                  onClick={() => setConfirmShare(true)}
                >
                  {t('createPublicLink')}
                </button>
              ) : (
                <div
                  role='group'
                  aria-label={t('confirmPublicSharing')}
                  className='space-y-2 text-sm text-zinc-700 dark:text-zinc-300'
                >
                  <p>
                    {t('publishCollectionConfirm')}
                  </p>
                  <button
                    disabled={disabled}
                    className={primaryControl}
                    onClick={async () => {
                      if (await store.change(selected.id, { public: true }))
                        setConfirmShare(false);
                    }}
                  >
                    {t('enablePublicSharing')}
                  </button>{' '}
                  <button
                    className={control}
                    onClick={() => setConfirmShare(false)}
                  >
                    {t('cancelSharing')}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}
      {!entries.length ? (
        <p className='rounded-lg border border-dashed border-black/15 bg-white/60 p-6 text-zinc-600 dark:border-white/15 dark:bg-[#14120e] dark:text-zinc-400'>
          {selected
            ? t('collectionEmptyOrganize')
            : t('noSavedFavoritesYet')}
        </p>
      ) : (
        <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-3'>
          {entries.map(({ type, key }) => (
            <article
              key={JSON.stringify([type, key])}
              className='min-w-0 space-y-3 rounded-lg border border-black/10 bg-white p-5 transition-colors hover:border-amber-500/60 dark:border-white/10 dark:bg-[#14120e] dark:hover:border-amber-400/50'
            >
              <div className='flex items-center gap-3'>
                <Link
                  to={`/?q=${encodeURIComponent(key)}`}
                  className='group min-w-0 flex-1 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500'
                >
                  <span className='font-mono text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300'>
                    {t(labelKeys[type])}
                  </span>
                  <h3 className='mt-1 break-words font-bold text-zinc-950 dark:text-zinc-50'>
                    {key}
                  </h3>
                  <span className='mt-2 inline-flex items-center gap-1 text-xs font-semibold text-zinc-500 transition-colors group-hover:text-amber-700 dark:text-zinc-400 dark:group-hover:text-amber-300'>
                    {t('findInDirectory')} <ArrowRight aria-hidden='true' className='h-3 w-3' />
                  </span>
                </Link>
                {!selected && (
                  <button
                    type='button'
                    aria-label={t('removeKeyFromFavorites', { name: key })}
                    disabled={!canSave}
                    onClick={() => toggle(type, key)}
                    className='shrink-0 rounded-md bg-amber-100 p-2 text-amber-700 transition-colors hover:bg-amber-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 disabled:opacity-50 dark:bg-amber-400/15 dark:text-amber-300 dark:hover:bg-amber-400/25'
                  >
                    <Bookmark aria-hidden='true' className='h-5 w-5 fill-current' />
                  </button>
                )}
              </div>
              {selected ? (
                <button
                  disabled={disabled}
                  className={control}
                  onClick={() => {
                    void store.change(selected.id, {
                      entry: { type, key },
                      saved: false,
                    });
                  }}
                >
                  {t('removeFromCollection')}
                </button>
              ) : (
                !!store.collections.length && (
                  <details className='text-sm text-zinc-700 dark:text-zinc-300'>
                    <summary className='cursor-pointer font-semibold hover:text-amber-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:hover:text-amber-300'>{t('organize')}</summary>
                    <div className='mt-2 space-y-2'>
                      {store.collections.map(collection => (
                        <label
                          key={collection.id}
                          className='flex items-start gap-2 break-words'
                        >
                          <input
                            type='checkbox'
                            aria-label={t('addKeyToCollection', { name: key, collection: collection.name })}
                            disabled={disabled}
                            checked={collection.entries.some(
                              item => item.type === type && item.key === key
                            )}
                            onChange={event => {
                              void store.change(collection.id, {
                                entry: { type, key },
                                saved: event.target.checked,
                              });
                            }}
                            className='mt-1 accent-amber-500'
                          />
                          {collection.name}
                        </label>
                      ))}
                    </div>
                  </details>
                )
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
