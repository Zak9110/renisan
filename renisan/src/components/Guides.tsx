import { useI18n } from '../hooks/useI18n';
import { Icon, type IconName } from './Icon';
import type { TranslationKeys } from '../lib/i18n';

type NavTarget = 'checker' | 'scholarships' | 'wishlist';

interface GuidesProps {
  onNavigate: (tab: NavTarget) => void;
}

interface GuideDef {
  id: string;
  icon: IconName;
  titleKey: keyof TranslationKeys;
  introKey: keyof TranslationKeys;
  stepKeys: (keyof TranslationKeys)[];
  cta?: { tab: NavTarget; labelKey: keyof TranslationKeys };
}

const GUIDES: GuideDef[] = [
  {
    id: 'chances',
    icon: 'target',
    titleKey: 'guideChancesTitle',
    introKey: 'guideChancesIntro',
    stepKeys: ['guideChancesStep1', 'guideChancesStep2', 'guideChancesStep3', 'guideChancesStep4'],
    cta: { tab: 'checker', labelKey: 'guideCtaChecker' }
  },
  {
    id: 'documents',
    icon: 'document',
    titleKey: 'guideDocsTitle',
    introKey: 'guideDocsIntro',
    stepKeys: ['guideDocsStep1', 'guideDocsStep2', 'guideDocsStep3', 'guideDocsStep4', 'guideDocsStep5'],
    cta: { tab: 'wishlist', labelKey: 'guideCtaLists' }
  },
  {
    id: 'scams',
    icon: 'alert',
    titleKey: 'guideScamsTitle',
    introKey: 'guideScamsIntro',
    stepKeys: ['guideScamsStep1', 'guideScamsStep2', 'guideScamsStep3', 'guideScamsStep4'],
    cta: { tab: 'scholarships', labelKey: 'guideCtaVerified' }
  },
  {
    id: 'essay',
    icon: 'pen',
    titleKey: 'guideEssayTitle',
    introKey: 'guideEssayIntro',
    stepKeys: ['guideEssayStep1', 'guideEssayStep2', 'guideEssayStep3', 'guideEssayStep4']
  },
  {
    id: 'offline',
    icon: 'shield',
    titleKey: 'guideOfflineTitle',
    introKey: 'guideOfflineIntro',
    stepKeys: ['guideOfflineStep1', 'guideOfflineStep2', 'guideOfflineStep3']
  },
  {
    id: 'deadlines',
    icon: 'calendar',
    titleKey: 'guideDeadlinesTitle',
    introKey: 'guideDeadlinesIntro',
    stepKeys: ['guideDeadlinesStep1', 'guideDeadlinesStep2', 'guideDeadlinesStep3'],
    cta: { tab: 'scholarships', labelKey: 'guideCtaDeadlines' }
  }
];

export function Guides({ onNavigate }: GuidesProps) {
  const { t } = useI18n();

  const go = (tab: NavTarget) => {
    onNavigate(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div class="guides-container">
      <div class="guides-hero">
        <h2 class="guides-hero__title">{t('guidesTitle')}</h2>
        <p class="guides-hero__subtitle">{t('guidesSubtitle')}</p>
      </div>

      <div class="guides-layout">
        <nav aria-label={t('guidesContents')} class="guides-toc">
          <p class="guides-toc__label">{t('guidesContents')}</p>
          {GUIDES.map((g) => (
            <a key={g.id} href={`#guide-${g.id}`} class="guides-toc__link">
              <Icon name={g.icon} size={15} />
              <span>{t(g.titleKey)}</span>
            </a>
          ))}
        </nav>

        <div class="guides-list">
          {GUIDES.map((g) => (
            <section key={g.id} id={`guide-${g.id}`} class="guide-card">
              <div class="guide-card__head">
                <span class="guide-card__icon">
                  <Icon name={g.icon} size={22} />
                </span>
                <div>
                  <h3 class="guide-card__title">{t(g.titleKey)}</h3>
                  <p class="guide-card__intro">{t(g.introKey)}</p>
                </div>
              </div>

              <ol class="guide-steps">
                {g.stepKeys.map((key, idx) => (
                  <li key={key} class="guide-step">
                    <span class="guide-step__num">{idx + 1}</span>
                    <p class="guide-step__text">{t(key)}</p>
                  </li>
                ))}
              </ol>

              {g.cta && (
                <div>
                  <button type="button" class="pill-btn pill-btn--active" onClick={() => go(g.cta!.tab)}>
                    <span>{t(g.cta.labelKey)}</span>
                    <span class="flip-rtl" aria-hidden="true">→</span>
                  </button>
                </div>
              )}
            </section>
          ))}

          <p class="guide-disclaimer">{t('guidesDisclaimer')}</p>
        </div>
      </div>
    </div>
  );
}
