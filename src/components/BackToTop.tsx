/**
 * @license
 * MIT
 * Collective AI Tools (https://collectiveai.tools)
 */

import React, { useState, useEffect } from 'react';
import { ChevronUpIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useLocale } from '../lib/i18n';

interface BackToTopProps {
  showAfter?: number;
  className?: string;
}

const BackToTop: React.FC<BackToTopProps> = ({ 
  showAfter = 300, 
  className 
}) => {
  const { t } = useLocale();
  const [isVisible, setIsVisible] = useState(false);
  const [nearBottom, setNearBottom] = useState(false);

  useEffect(() => {
    const toggleVisibility = () => {
      setIsVisible(window.pageYOffset > showAfter);
      // At page end, lift clear of the footer language/sponsor bar.
      const doc = document.documentElement;
      setNearBottom(window.pageYOffset + window.innerHeight > doc.scrollHeight - 180);
    };

    window.addEventListener('scroll', toggleVisibility);

    return () => {
      window.removeEventListener('scroll', toggleVisibility);
    };
  }, [showAfter]);

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  };

  if (!isVisible) {
    return null;
  }

  return (
    <button
      onClick={scrollToTop}
      className={cn(
        nearBottom
          ? "fixed bottom-[calc(8.5rem+env(safe-area-inset-bottom))] right-5 z-50 sm:bottom-32 sm:right-8"
          : "fixed bottom-[calc(1.25rem+env(safe-area-inset-bottom))] right-5 z-50 sm:bottom-8 sm:right-8",
        "flex h-12 items-center gap-1 rounded-full py-1 pl-1.5 pr-3.5 text-sm font-bold",
        "bg-zinc-950 text-amber-300 dark:bg-amber-400 dark:text-zinc-950",
        "shadow-[3px_3px_0_#ffb020] dark:shadow-[3px_3px_0_rgb(255_255_255/0.35)]",
        "transition-[transform,bottom] duration-200 ease-in-out motion-reduce:transition-none",
        "focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2",
        "hover:-translate-y-0.5",
        className
      )}
      aria-label={t('backToTop')}
      title={t('backToTop')}
    >
      <img src="/mascot/head.webp" alt="" width={40} height={40} loading="lazy" className="h-9 w-9 object-contain" /><span>{t('backToTop')}</span>
      <ChevronUpIcon className="absolute -right-1 -top-1 h-4 w-4 rounded-full bg-amber-400 text-zinc-950" aria-hidden="true" />
    </button>
  );
};

export default BackToTop;