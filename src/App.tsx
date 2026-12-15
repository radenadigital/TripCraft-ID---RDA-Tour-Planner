import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BudgetItemsSection } from './components/BudgetItemsSection';
import { CommissionSection } from './components/CommissionSection';
import { Header, WorkspaceToolbar } from './components/Header';
import { MobileBottomNav } from './components/MobileBottomNav';
import { PdfExportModal } from './components/PdfExportModal';
import { PrintReport } from './components/PrintReport';
import { ResetModal } from './components/ResetModal';
import { RosterSection } from './components/RosterSection';
import { SummaryPanel } from './components/SummaryPanel';
import { TripInfoSection } from './components/TripInfoSection';
import { generateTripPdf } from './utils/pdfExport';
import {
  CostCategory,
  CostItem,
  InfoSubTab,
  NavTab,
  QuickPreset,
  RosterEntry,
  TripPlanState,
} from './types/trip';
import {
  addDaysToIsoDate,
  buildWhatsAppSummary,
  calculateRosterStats,
  calculateTripTotals,
  CATEGORY_META,
  getBlankResetState,
  getDemoState,
  STORAGE_KEY,
  THEME_STORAGE_KEY,
  uid,
} from './utils/tripUtils';

function loadInitialState(): TripPlanState {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved) as Partial<TripPlanState>;
      const base = getDemoState();
      const merged: TripPlanState = {
        ...base,
        ...parsed,
        items: {
          transport: parsed.items?.transport ?? base.items.transport,
          accommodation: parsed.items?.accommodation ?? base.items.accommodation,
          tickets: parsed.items?.tickets ?? base.items.tickets,
          consumption: parsed.items?.consumption ?? base.items.consumption,
        },
        routes: (parsed.routes ?? base.routes).map((r) => ({
          ...r,
          direction: r.direction ?? 'departure',
        })),
        itinerary: parsed.itinerary ?? base.itinerary,
        roster: parsed.roster ?? base.roster,
      };
      if (merged.tripDate && !merged.tripEndDate) {
        merged.tripEndDate = addDaysToIsoDate(
          merged.tripDate,
          Math.max(0, (merged.tripDays || 1) - 1)
        );
      }
      return merged;
    }
  } catch {
    // fallback to demo state
  }
  return getDemoState();
}

export default function App() {
  const [state, setState] = useState<TripPlanState>(loadInitialState);
  const [activeTab, setActiveTab] = useState<NavTab>('info');
  const [infoSubTab, setInfoSubTab] = useState<InfoSubTab>('details');
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [isPdfModalOpen, setIsPdfModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof document !== 'undefined') {
      return document.documentElement.classList.contains('dark');
    }
    return false;
  });

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [isDark]);

  // Debounced auto-save to localStorage for smooth mobile typing performance
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch {
        // ignore quota errors
      }
    }, 250);
    return () => window.clearTimeout(timer);
  }, [state]);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 2800);
  }, []);

  const calc = useMemo(() => calculateTripTotals(state), [state]);

  const totalItemCount = useMemo(
    () =>
      (state.items.transport?.length || 0) +
      (state.items.accommodation?.length || 0) +
      (state.items.tickets?.length || 0) +
      (state.items.consumption?.length || 0),
    [state.items]
  );

  const handleSelectTab = useCallback((tab: NavTab, targetInfoSubTab?: InfoSubTab) => {
    setActiveTab(tab);
    if (tab === 'info' && targetInfoSubTab) {
      setInfoSubTab(targetInfoSubTab);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleUpdateState = useCallback((patch: Partial<TripPlanState>) => {
    setState((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleAddItem = useCallback(
    (category: CostCategory, custom?: QuickPreset) => {
      const base = custom ?? CATEGORY_META[category].defaultItem();
      const newItem: CostItem = {
        id: uid(),
        name: base.name,
        qty: Math.max(1, base.qty),
        price: base.price,
        mult: Math.max(1, base.mult),
        multLabel: base.multLabel,
      };
      setState((prev) => ({
        ...prev,
        items: {
          ...prev.items,
          [category]: [...(prev.items[category] || []), newItem],
        },
      }));
      if (custom) {
        showToast(`"${custom.name}" ditambahkan!`);
      }
    },
    [showToast]
  );

  const handleUpdateItemField = useCallback(
    (
      category: CostCategory,
      id: string,
      field: keyof CostItem,
      value: string | number
    ) => {
      setState((prev) => ({
        ...prev,
        items: {
          ...prev.items,
          [category]: (prev.items[category] || []).map((item) =>
            item.id === id ? { ...item, [field]: value } : item
          ),
        },
      }));
    },
    []
  );

  const handleRemoveItem = useCallback((category: CostCategory, id: string) => {
    setState((prev) => ({
      ...prev,
      items: {
        ...prev.items,
        [category]: (prev.items[category] || []).filter((item) => item.id !== id),
      },
    }));
  }, []);

  const handleAddRosterItem = useCallback((vehicleKind: 'R2' | 'R4') => {
    const newEntry: RosterEntry = {
      id: uid(),
      riderName: '',
      passengerName: '',
      vehicleType:
        vehicleKind === 'R4'
          ? 'R4 - Mobil Pribadi / MPV'
          : 'R2 - Motor Touring',
      plateNumber: '',
      notes: '',
    };
    setState((prev) => ({
      ...prev,
      roster: [...(prev.roster || []), newEntry],
    }));
  }, []);

  const handleUpdateRosterField = useCallback(
    (id: string, field: keyof RosterEntry, value: string) => {
      setState((prev) => ({
        ...prev,
        roster: (prev.roster || []).map((row) =>
          row.id === id ? { ...row, [field]: value } : row
        ),
      }));
    },
    []
  );

  const handleRemoveRosterItem = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      roster: (prev.roster || []).filter((row) => row.id !== id),
    }));
  }, []);

  const handleSyncPaxFromRoster = useCallback(() => {
    const stats = calculateRosterStats(state.roster || []);
    if (stats.totalPeople < 2) {
      showToast(
        'Minimal terdapat 2 nama pada daftar rombongan untuk disinkronkan.'
      );
      return;
    }
    const paying = Math.max(2, stats.totalPeople - (state.freePax || 0));
    setState((prev) => ({ ...prev, payingPax: paying }));
    showToast(
      `Jumlah peserta diperbarui menjadi ${paying} orang (Total ${stats.totalPeople} orang di daftar).`
    );
  }, [state.roster, state.freePax, showToast]);

  const handleLoadDemo = useCallback(() => {
    setState(getDemoState());
    showToast('Contoh simulasi paket wisata Bandung dimuat!');
  }, [showToast]);

  const handleConfirmReset = useCallback(() => {
    setState(getBlankResetState());
    setIsResetModalOpen(false);
    showToast('Semua data berhasil direset ke awal.');
  }, [showToast]);

  const handleCopyWhatsApp = useCallback(async () => {
    const text = buildWhatsAppSummary(state, calc);
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        showToast('Ringkasan paket disalin! Siap ditempel di WhatsApp.');
        return;
      }
    } catch {
      // fallback below
    }

    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    try {
      document.execCommand('copy');
      showToast('Ringkasan paket disalin! Siap ditempel di WhatsApp.');
    } catch {
      showToast('Gagal menyalin teks.');
    }
    document.body.removeChild(textarea);
  }, [state, calc, showToast]);

  const handleDownloadPdf = useCallback(() => {
    try {
      const { filename } = generateTripPdf(state, calc);
      showToast(`File PDF berhasil diunduh (${filename}).`);
    } catch {
      showToast('Gagal membuat file PDF. Membuka pratinjau dokumen...');
      setIsPdfModalOpen(true);
    }
  }, [state, calc, showToast]);

  const handleOpenPdfModal = useCallback(() => {
    setIsPdfModalOpen(true);
  }, []);

  const handlePrintBrowser = useCallback(() => {
    const isInIframe = typeof window !== 'undefined' && window.self !== window.top;
    try {
      window.print();
      if (isInIframe) {
        showToast(
          'Jika dialog cetak diblokir pratinjau, gunakan tombol Unduh File PDF (.pdf).'
        );
      }
    } catch {
      showToast('Gunakan tombol Unduh File PDF (.pdf) untuk menyimpan dokumen.');
    }
  }, [showToast]);

  return (
    <div id="top" className="min-h-screen flex flex-col maroon-gold-canvas text-stone-900 dark:text-amber-50">
      {/* Top Bar */}
      <Header
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onExportPdf={handleDownloadPdf}
      />

      {/* Main Content */}
      <main className="no-print flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6 pb-24 md:pb-12">
        <WorkspaceToolbar
          isDark={isDark}
          onToggleTheme={() => setIsDark((prev) => !prev)}
          onLoadDemo={handleLoadDemo}
          onOpenReset={() => setIsResetModalOpen(true)}
          perPaxPrice={calc.finalPerPax}
          payingPax={calc.payingPax}
          onOpenSummary={() => handleSelectTab('summary')}
        />

        {activeTab === 'summary' ? (
          <SummaryPanel
            state={state}
            calc={calc}
            variant="full"
            onCopyWhatsApp={handleCopyWhatsApp}
            onExportPdf={handleOpenPdfModal}
            onPrevStep={() => handleSelectTab('commission')}
            onNavigateTab={handleSelectTab}
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Active Navigation Workspace */}
            <div className="lg:col-span-8">
              {activeTab === 'info' && (
                <TripInfoSection
                  state={state}
                  subTab={infoSubTab}
                  onChangeSubTab={setInfoSubTab}
                  onUpdate={handleUpdateState}
                  onShowToast={showToast}
                  onNextStep={() => handleSelectTab('budget')}
                />
              )}

              {activeTab === 'budget' && (
                <BudgetItemsSection
                  items={state.items}
                  tripDays={state.tripDays}
                  tripNights={state.tripNights}
                  totalAllPax={calc.totalAllPax}
                  onAddItem={handleAddItem}
                  onUpdateField={handleUpdateItemField}
                  onRemoveItem={handleRemoveItem}
                  onPrevStep={() => handleSelectTab('info')}
                  onNextStep={() => handleSelectTab('roster')}
                />
              )}

              {activeTab === 'roster' && (
                <RosterSection
                  roster={state.roster || []}
                  onAddRosterItem={handleAddRosterItem}
                  onUpdateRosterField={handleUpdateRosterField}
                  onRemoveRosterItem={handleRemoveRosterItem}
                  onSyncPax={handleSyncPaxFromRoster}
                  onPrevStep={() => handleSelectTab('budget')}
                  onNextStep={() => handleSelectTab('commission')}
                />
              )}

              {activeTab === 'commission' && (
                <CommissionSection
                  state={state}
                  calc={calc}
                  onUpdate={handleUpdateState}
                  onPrevStep={() => handleSelectTab('roster')}
                  onNextStep={() => handleSelectTab('summary')}
                />
              )}
            </div>

            {/* Sticky Real-Time Summary Sidebar on Desktop */}
            <aside className="hidden lg:block lg:col-span-4 lg:sticky lg:top-20">
              <SummaryPanel
                state={state}
                calc={calc}
                variant="sidebar"
                onCopyWhatsApp={handleCopyWhatsApp}
                onExportPdf={handleOpenPdfModal}
              />
            </aside>
          </div>
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="no-print bg-[#360610]/90 dark:bg-[#110205]/95 border-t border-amber-400/25 py-5 pb-24 md:pb-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <p className="text-xs sm:text-sm text-amber-100/80">
            @2026 <strong className="text-amber-300">TripCraft ID - RDA Tour Planner</strong> · Powered By Radena Digital · All Right Reserved
          </p>
        </div>
      </footer>

      {/* Mobile Bottom Navigation */}
      <MobileBottomNav
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        itemCount={totalItemCount}
        rosterCount={(state.roster || []).length}
      />

      {/* Reset Confirmation Modal */}
      <ResetModal
        open={isResetModalOpen}
        onCancel={() => setIsResetModalOpen(false)}
        onConfirm={handleConfirmReset}
      />

      {/* PDF Preview & Export Modal */}
      <PdfExportModal
        open={isPdfModalOpen}
        state={state}
        calc={calc}
        onClose={() => setIsPdfModalOpen(false)}
        onDownloadPdf={handleDownloadPdf}
        onPrintBrowser={handlePrintBrowser}
      />

      {/* Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="no-print fixed bottom-20 md:bottom-6 right-4 z-50 bg-[#2A060D] dark:bg-amber-400 text-amber-50 dark:text-[#2A060D] border border-amber-400/40 dark:border-amber-300 text-xs sm:text-sm font-semibold px-4 py-3 rounded-xl shadow-lg max-w-xs sm:max-w-sm"
        >
          {toastMessage}
        </div>
      )}

      {/* Formal Print-Only PDF Document */}
      <PrintReport state={state} calc={calc} />
    </div>
  );
}
