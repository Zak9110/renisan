import { useState, useEffect, useCallback } from 'preact/hooks';
import { Icon } from './Icon';
import { useI18n } from '../hooks/useI18n';
import { Header } from './Header';
import { EligibilityChecker } from './EligibilityChecker';
import { ScholarshipDirectory } from './ScholarshipDirectory';
import { Wishlist } from './Wishlist';
import { Guides } from './Guides';
import { DisclaimerBanner } from './DisclaimerBanner';
import { Footer } from './Footer';
import { Hero } from './Hero';
import { HomeHighlights } from './HomeHighlights';
import type { ComponentChildren } from 'preact';
import type { AdmissionSystem, FederalCutoff, KRGCutoff, Scholarship, DatasetMeta } from '../lib/types';
import { loadMeta, loadFederalCutoffs, loadKRGCutoffs, loadScholarships, clearDataCache } from '../lib/data-loader';
import { getWishlist, onWishlistChange } from '../lib/wishlist';
import { getProfile } from '../lib/profile';
import { normalizeDigits } from '../lib/normalizer';
import type { MeterStream, MeterSystem } from '../lib/meter';

type Tab = 'checker' | 'scholarships' | 'wishlist' | 'guides';

export function App() {
  const { t, lang, config, isLoaded } = useI18n();
  const [activeTab, setActiveTabState] = useState<Tab>(() => {
    if (typeof window === 'undefined') return 'checker';
    const tabParam = new URLSearchParams(window.location.search).get('tab');
    if (tabParam === 'scholarships' || tabParam === 'wishlist' || tabParam === 'guides') return tabParam;
    return 'checker';
  });

  const [wishlistCount, setWishlistCount] = useState<number>(() => getWishlist().length);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [scholarshipTypeFilter, setScholarshipTypeFilter] = useState<string | null>(null);
  const [quickApply, setQuickApply] = useState<{
    score: string;
    stream: MeterStream;
    system: 'all' | AdmissionSystem;
    seq: number;
  } | null>(null);

  const [studentScore, setStudentScore] = useState<number | null>(() => {
    if (typeof window === 'undefined') return null;
    const raw = new URLSearchParams(window.location.search).get('score') ?? getProfile().score ?? null;
    const n = raw ? parseFloat(normalizeDigits(raw)) : NaN;
    return Number.isFinite(n) && n >= 0 && n <= 110 ? n : null;
  });

  useEffect(() => {
    if (!isLoaded) return;
    document.title = `${t('appName')} | ${t('appTagline')}`;
    document.querySelector('meta[name="description"]')?.setAttribute('content', t('appTagline'));
  }, [lang, isLoaded, t]);

  useEffect(() => {
    return onWishlistChange(() => {
      setWishlistCount(getWishlist().length);
    });
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      setShowScrollTop(window.scrollY > 400);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const setActiveTab = (tab: Tab) => {
    setActiveTabState(tab);
    const url = new URL(window.location.href);
    if (tab === 'checker') {
      url.searchParams.delete('tab');
    } else {
      url.searchParams.set('tab', tab);
    }
    window.history.replaceState(null, '', url.pathname + url.search + url.hash);
  };

  const openScholarships = (filterType?: string) => {
    setScholarshipTypeFilter(filterType ?? 'all');
    setActiveTab('scholarships');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openGuides = () => {
    setActiveTab('guides');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleApplyMeter = (params: { score: string; stream: MeterStream; system: MeterSystem }) => {
    setQuickApply((prev) => ({
      score: params.score,
      stream: params.stream,
      system: params.system,
      seq: (prev?.seq ?? 0) + 1
    }));
  };

  const [meta, setMeta] = useState<DatasetMeta | null>(null);
  const [federalData, setFederalData] = useState<FederalCutoff[]>([]);
  const [krgData, setKrgData] = useState<KRGCutoff[]>([]);
  const [scholarships, setScholarships] = useState<Scholarship[]>([]);
  const [dataLoaded, setDataLoaded] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [isOfflineReady, setIsOfflineReady] = useState(false);

  const loadData = useCallback(() => {
    setDataLoaded(false);
    setLoadError(false);
    Promise.all([
      loadMeta(),
      loadFederalCutoffs(),
      loadKRGCutoffs(),
      loadScholarships()
    ]).then(([m, fed, krg, sch]) => {
      setMeta(m);
      setFederalData(fed);
      setKrgData(krg);
      setScholarships(sch);
    }).catch(err => {
      console.error('[Renisan] Failed to load data:', err);
      clearDataCache();
      setLoadError(true);
    }).finally(() => {
      setDataLoaded(true);
    });
  }, []);

  useEffect(() => {
    loadData();

    if ('serviceWorker' in navigator) {
      setIsOfflineReady(navigator.serviceWorker.controller !== null);
      const onControllerChange = () => setIsOfflineReady(true);
      navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);
      return () => navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
    }
  }, [loadData]);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderPanel = (content: ComponentChildren) => {
    if (!dataLoaded) {
      return (
        <div class="app-loading" role="status">
          <div class="loading-spinner" />
          <p class="app-loading__text">{t('loading')}</p>
        </div>
      );
    }
    if (loadError) {
      return (
        <div class="empty-state" role="alert">
          <span class="empty-state__icon"><Icon name="alert" size={28} /></span>
          <h3 class="empty-state__title">{t('error')}</h3>
          <button type="button" class="pill-btn empty-state__action" onClick={loadData}>
            {t('retry')}
          </button>
        </div>
      );
    }
    return content;
  };

  if (!isLoaded) {
    return (
      <div class="app-loading" role="status" aria-label={config.loadingLabel}>
        <div class="loading-spinner" />
      </div>
    );
  }

  return (
    <div class="app-shell">
      <Header isOfflineReady={isOfflineReady} />
      <div class="frieze" aria-hidden="true" />

      <div class="tab-nav-wrap">
        <nav class="tab-nav" role="tablist">
          <button
            id="tab-checker"
            class={`tab-nav__btn ${activeTab === 'checker' ? 'tab-nav__btn--active' : ''}`}
            role="tab"
            aria-selected={activeTab === 'checker'}
            aria-controls="panel-checker"
            onClick={() => setActiveTab('checker')}
          >
            <svg aria-hidden="true" class="tab-nav__icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
            </svg>
            <span>{t('navChecker')}</span>
          </button>

          <button
            id="tab-scholarships"
            class={`tab-nav__btn ${activeTab === 'scholarships' ? 'tab-nav__btn--active' : ''}`}
            role="tab"
            aria-selected={activeTab === 'scholarships'}
            aria-controls="panel-scholarships"
            onClick={() => setActiveTab('scholarships')}
          >
            <svg aria-hidden="true" class="tab-nav__icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M12 14l9-5-9-5-9 5 9 5z" />
              <path d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
            </svg>
            <span>{t('navScholarships')}</span>
          </button>

          <button
            id="tab-wishlist"
            class={`tab-nav__btn ${activeTab === 'wishlist' ? 'tab-nav__btn--active' : ''}`}
            role="tab"
            aria-selected={activeTab === 'wishlist'}
            aria-controls="panel-wishlist"
            onClick={() => setActiveTab('wishlist')}
          >
            <svg aria-hidden="true" class="tab-nav__icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2">
              <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
            </svg>
            <span>{t('navWishlist')}</span>
            {wishlistCount > 0 && (
              <span class="tab-nav__badge">{wishlistCount}</span>
            )}
          </button>

          <button
            id="tab-guides"
            class={`tab-nav__btn ${activeTab === 'guides' ? 'tab-nav__btn--active' : ''}`}
            role="tab"
            aria-selected={activeTab === 'guides'}
            aria-controls="panel-guides"
            onClick={() => setActiveTab('guides')}
          >
            <svg aria-hidden="true" class="tab-nav__icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M2 3h6a4 4 0 014 4v14a3 3 0 00-3-3H2z" />
              <path d="M22 3h-6a4 4 0 00-4 4v14a3 3 0 013-3h7z" />
            </svg>
            <span>{t('navGuides')}</span>
          </button>
        </nav>
      </div>

      <main class="app-main-content">
        {activeTab === 'checker' && (
          <div id="panel-checker" role="tabpanel" aria-labelledby="tab-checker" class="fade-in">
            {dataLoaded && !loadError && (
              <Hero
                meta={meta}
                federalData={federalData}
                krgData={krgData}
                scholarshipCount={scholarships.length}
                initialScore={studentScore}
                onApplyMeter={handleApplyMeter}
                onOpenScholarships={() => openScholarships()}
                onOpenGuides={openGuides}
              />
            )}
            <div class="app-inner">
              <DisclaimerBanner meta={meta} />
              {renderPanel(
                <>
                  <EligibilityChecker
                    federalData={federalData}
                    krgData={krgData}
                    scholarships={scholarships}
                    meta={meta}
                    quickApply={quickApply}
                    onScoreChange={setStudentScore}
                    onOpenScholarshipsWithScore={(gpa) => {
                      setStudentScore(gpa);
                      openScholarships();
                    }}
                  />
                  <HomeHighlights
                    scholarships={scholarships}
                    onOpenScholarships={openScholarships}
                    onOpenGuides={openGuides}
                  />
                </>
              )}
            </div>
          </div>
        )}

        {activeTab === 'scholarships' && (
          <div id="panel-scholarships" role="tabpanel" aria-labelledby="tab-scholarships" class="app-inner fade-in" style={{ paddingTop: 'var(--space-6)' }}>
            <DisclaimerBanner meta={meta} />
            {renderPanel(
              <ScholarshipDirectory
                scholarships={scholarships}
                initialStudentScore={studentScore}
                initialTypeFilter={scholarshipTypeFilter}
              />
            )}
          </div>
        )}

        {activeTab === 'wishlist' && (
          <div id="panel-wishlist" role="tabpanel" aria-labelledby="tab-wishlist" class="app-inner fade-in" style={{ paddingTop: 'var(--space-6)' }}>
            <DisclaimerBanner meta={meta} />
            {renderPanel(
              <Wishlist
                onGoToChecker={() => setActiveTab('checker')}
                studentScore={studentScore}
                meta={meta}
              />
            )}
          </div>
        )}

        {activeTab === 'guides' && (
          <div id="panel-guides" role="tabpanel" aria-labelledby="tab-guides" class="app-inner fade-in" style={{ paddingTop: 'var(--space-6)' }}>
            <Guides onNavigate={setActiveTab} />
          </div>
        )}
      </main>

      <div class="app-inner">
        <Footer meta={meta} onNavigate={setActiveTab} />
      </div>

      {showScrollTop && (
        <button
          type="button"
          class="back-to-top-btn fade-in"
          onClick={scrollToTop}
          aria-label={t('backToTop')}
          title={t('backToTop')}
        >
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
            <polyline points="18 15 12 9 6 15" />
          </svg>
        </button>
      )}
    </div>
  );
}
