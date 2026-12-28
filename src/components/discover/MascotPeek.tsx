import { useRef, useState, useSyncExternalStore } from 'react';
import { X } from 'lucide-react';
import { MascotLeaderboard } from './MascotLeaderboard';
import { useLocale } from '@/lib/i18n';

const SEEN_KEY = 'mascot-peek-seen';
const noSubscribe = () => () => {};
const hasNotSeen = () => {
  try {
    return !localStorage.getItem(SEEN_KEY);
  } catch {
    return false;
  }
};

export function MascotPeek() {
  const { t } = useLocale();
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const firstVisit = useSyncExternalStore(noSubscribe, hasNotSeen, () => false);
  const [hintDismissed, setHintDismissed] = useState(false);

  const openSheet = () => {
    setOpen(true);
    setHintDismissed(true);
    try {
      localStorage.setItem(SEEN_KEY, '1');
    } catch {
      // Private mode can refuse storage; the hint then just shows again next visit.
    }
    dialog.current?.showModal();
  };

  return (
    <>
      <button
        type="button"
        aria-label={t('openTop5')}
        aria-haspopup="dialog"
        onClick={openSheet}
        className="ml-peek lg:hidden"
      >
        <img src="/mascot/head.webp" alt="" width={80} height={48} className="ml-peek-head" />
        {firstVisit && !hintDismissed && (
          <span aria-hidden="true" className="ml-say ml-peek-hint">{t('hiTop5')}</span>
        )}
      </button>
      <dialog
        ref={dialog}
        aria-label={t('topVoted')}
        className="ml-sheet"
        onClose={() => setOpen(false)}
        onClick={event => event.target === dialog.current && dialog.current?.close()}
      >
        <div className="ml-sheet-body">
          <button
            type="button"
            aria-label={t('close')}
            onClick={() => dialog.current?.close()}
            className="absolute right-3 top-3 z-10 rounded-full p-2 text-gray-500 hover:bg-black/5 dark:text-gray-400 dark:hover:bg-white/10"
          >
            <X aria-hidden="true" className="h-5 w-5" />
          </button>
          {open && <MascotLeaderboard inSheet />}
        </div>
      </dialog>
    </>
  );
}
