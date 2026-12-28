import React from 'react';
import CommunityPrompts from './CommunityPrompts';
import PageHeader from './PageHeader';
import { MessageSquare } from 'lucide-react';
import SEO from './SEO';
import { useLocale } from '@/lib/i18n';

const CommunityPromptsPage: React.FC = () => {
  const { t } = useLocale();
  return (
    <div className="min-h-screen bg-[#fbf8ef] pb-12 pt-12 text-zinc-950 dark:bg-[#100e0a] dark:text-zinc-50">
      <SEO
        title={t('promptsSeoTitle')}
        description={t('promptsSeoDesc')}
      />

      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <PageHeader
          title={t('promptsLibrary')}
          description={t('promptsPageDesc')}
          icon={MessageSquare}
          accent="amber"
        />
      </div>

      <CommunityPrompts showHeader={false} />
    </div>
  );
};

export default CommunityPromptsPage;
