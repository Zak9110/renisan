import { useMemo } from 'preact/hooks';
import { useI18n } from '../hooks/useI18n';
import { Icon } from './Icon';
import { TiltCard } from './TiltCard';
import type { Scholarship } from '../lib/types';
import { getEffectiveStatus } from '../lib/status';
import { getDaysUntilDeadline } from '../lib/matcher';
import { localizePlace } from '../lib/places';
import { formatDate } from '../lib/format';
import { pickLocalized } from '../lib/i18n';
import { visualForType } from '../lib/media';

interface HomeHighlightsProps {
  scholarships: Scholarship[];
  onOpenScholarships: (filterType?: string) => void;
  onOpenGuides: () => void;
}

export function HomeHighlights({ scholarships, onOpenScholarships, onOpenGuides }: HomeHighlightsProps) {
  const { t, tf, lang } = useI18n();

  const closingSoon = useMemo(() => {
    return scholarships
      .filter((s) => {
        const st = getEffectiveStatus(s);
        return (st === 'open' || st === 'upcoming') && !!s.deadline && /^\d{4}-\d{2}-\d{2}$/.test(s.deadline);
      })
      .sort((a, b) => (a.deadline ?? '9999-12-31').localeCompare(b.deadline ?? '9999-12-31'))
      .slice(0, 4);
  }, [scholarships]);

  const counts = useMemo(() => {
    const c = { full: 0, partial: 0, exchange: 0 };
    for (const s of scholarships) {
      if (getEffectiveStatus(s) === 'discontinued') continue;
      if (s.type === 'full_scholarship') c.full++;
      else if (s.type === 'partial_scholarship') c.partial++;
      else if (s.type === 'exchange') c.exchange++;
    }
    return c;
  }, [scholarships]);

  const localizedTitle = (s: Scholarship) =>
    pickLocalized(lang, { ar: s.name_ar, ckb: s.name_ckb, kmr: s.name_kmr, en: s.name }) ?? s.name;

  const typeLabel = (type: Scholarship['type']) => {
    if (type === 'full_scholarship') return t('scholarshipFullScholarship');
    if (type === 'partial_scholarship') return t('scholarshipPartialScholarship');
    if (type === 'exchange') return t('scholarshipExchange');
    return t('scholarshipFellowship');
  };

  const categories = [
    {
      key: 'full_scholarship',
      label: t('scholarshipFullScholarship'),
      visual: visualForType('full_scholarship'),
      count: counts.full,
      onClick: () => onOpenScholarships('full_scholarship')
    },
    {
      key: 'partial_scholarship',
      label: t('scholarshipPartialScholarship'),
      visual: visualForType('training'),
      count: counts.partial,
      onClick: () => onOpenScholarships('partial_scholarship')
    },
    {
      key: 'exchange',
      label: t('scholarshipExchange'),
      visual: visualForType('exchange'),
      count: counts.exchange,
      onClick: () => onOpenScholarships('exchange')
    },
    {
      key: 'guides',
      label: t('navGuides'),
      visual: visualForType('fellowship'),
      count: 6,
      onClick: onOpenGuides
    }
  ];

  const trustItems = [
    { icon: 'shield' as const, title: t('trust1Title'), body: t('trust1Body') },
    { icon: 'calendar' as const, title: t('trust2Title'), body: t('trust2Body') },
    { icon: 'target' as const, title: t('trust3Title'), body: t('trust3Body') },
    { icon: 'cap' as const, title: t('trust4Title'), body: t('trust4Body') }
  ];

  const faqs = [
    { q: t('faq1Q'), a: t('faq1A') },
    { q: t('faq2Q'), a: t('faq2A') },
    { q: t('faq3Q'), a: t('faq3A') }
  ];

  return (
    <div class="home-highlights">
      {/* Closing Soon */}
      {closingSoon.length > 0 && (
        <section class="home-section" aria-labelledby="closing-title">
          <div class="home-section__head">
            <div>
              <h2 id="closing-title" class="home-section__title">{t('closingTitle')}</h2>
              <p class="home-section__subtitle">{t('closingSubtitle')}</p>
            </div>
            <button type="button" class="pill-btn" onClick={() => onOpenScholarships()}>
              <span>{t('viewAll')}</span>
              <span class="flip-rtl" aria-hidden="true">→</span>
            </button>
          </div>

          <ul class="closing-grid">
            {closingSoon.map((s) => {
              const days = getDaysUntilDeadline(s);
              return (
                <li key={s.id}>
                  <TiltCard>
                    <button
                      type="button"
                      class="closing-card"
                      onClick={() => onOpenScholarships()}
                    >
                      <div class="opportunity-cover opportunity-cover--card">
                        <img
                          src={s.image_url || visualForType(s.type)}
                          alt=""
                          aria-hidden="true"
                          loading="lazy"
                          decoding="async"
                          class="opportunity-cover__img"
                        />
                        <div aria-hidden="true" class="opportunity-cover__scrim" />
                        <div class="opportunity-cover__top">
                          <span class="glass-pill">
                            {s.country_flag} {localizePlace(s.country, lang)}
                          </span>
                          {days != null && !s.deadline_estimated ? (
                            <span class="glass-pill glass-pill--gold">
                              {tf('daysRemaining', { days })}
                            </span>
                          ) : s.deadline ? (
                            <span class="glass-pill">
                              <bdi>{formatDate(s.deadline, lang)}</bdi>
                            </span>
                          ) : null}
                        </div>
                      </div>

                      <div class="closing-card__body">
                        <h3 class="closing-card__title">
                          <bdi>{localizedTitle(s)}</bdi>
                        </h3>
                        <p class="closing-card__provider">
                          <bdi>{s.provider}</bdi>
                        </p>
                        <div class="closing-card__meta">
                          <span class="cover-tag">{typeLabel(s.type)}</span>
                          {s.deadline_estimated && (
                            <span class="tag">{t('deadlineExpected')}</span>
                          )}
                        </div>
                      </div>
                    </button>
                  </TiltCard>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* Explore by Category */}
      <section class="home-section" aria-labelledby="categories-title">
        <div class="home-section__head">
          <div>
            <h2 id="categories-title" class="home-section__title">{t('categoriesTitle')}</h2>
            <p class="home-section__subtitle">{t('categoriesSubtitle')}</p>
          </div>
        </div>

        <ul class="category-grid">
          {categories.map((cat) => (
            <li key={cat.key}>
              <button type="button" class="category-card" onClick={cat.onClick}>
                <img
                  src={cat.visual}
                  alt=""
                  aria-hidden="true"
                  loading="lazy"
                  decoding="async"
                  class="category-card__img"
                />
                <div aria-hidden="true" class="category-card__scrim" />
                <span class="category-card__label">
                  <span>{cat.label}</span>
                  <span class="category-card__count">{cat.count}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      {/* Explained Verdicts */}
      <section class="home-section" aria-labelledby="verdicts-title">
        <div class="home-section__head">
          <h2 id="verdicts-title" class="home-section__title">{t('verdictTitle')}</h2>
        </div>
        <ul class="verdicts-grid">
          <li class="verdict-box verdict-box--go">
            <span class="verdict-box__tag">✓ GO · {t('verdictGo')}</span>
            <p class="verdict-box__body">{t('verdictGoDesc')}</p>
          </li>
          <li class="verdict-box verdict-box--maybe">
            <span class="verdict-box__tag">? MAYBE · {t('verdictMaybe')}</span>
            <p class="verdict-box__body">{t('verdictMaybeDesc')}</p>
          </li>
          <li class="verdict-box verdict-box--nogo">
            <span class="verdict-box__tag">✕ NO-GO · {t('verdictNoGo')}</span>
            <p class="verdict-box__body">{t('verdictNoGoDesc')}</p>
          </li>
        </ul>
      </section>

      {/* Built on Trust (Lapis Night Glazed Brick Band) */}
      <section class="home-section" aria-labelledby="trust-title">
        <div class="mesh-band">
          <div aria-hidden="true" class="brick-texture hero-band__texture" />
          <div aria-hidden="true" class="frieze" />
          <div class="mesh-band__inner">
            <h2 id="trust-title" class="mesh-band__title">{t('trustTitle')}</h2>
            <ul class="trust-grid">
              {trustItems.map((item) => (
                <li key={item.title} class="trust-item">
                  <span class="trust-item__icon"><Icon name={item.icon} size={22} /></span>
                  <h3 class="trust-item__title">{item.title}</h3>
                  <p class="trust-item__body">{item.body}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section class="home-section faq-layout" aria-labelledby="faq-title">
        <h2 id="faq-title" class="home-section__title">{t('faqTitle')}</h2>
        <div class="faq-list">
          {faqs.map(({ q, a }) => (
            <details key={q} class="faq-item">
              <summary>
                <span>{q}</span>
                <svg
                  aria-hidden="true"
                  class="faq-item__chev"
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                >
                  <polyline points="6 9 12 15 18 9" />
                </svg>
              </summary>
              <p class="faq-item__answer">{a}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
