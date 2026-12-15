import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { ArchiveSection } from './components/ArchiveSection';
import { BudgetItemsSection } from './components/BudgetItemsSection';
import { BusinessProfileSection } from './components/BusinessProfileSection';
import { CommissionSection } from './components/CommissionSection';
import { Header, WorkspaceToolbar } from './components/Header';
import { MobileBottomNav } from './components/MobileBottomNav';
import { PdfExportModal } from './components/PdfExportModal';
import { PrintReport } from './components/PrintReport';
import { ResetModal } from './components/ResetModal';
import { RosterSection, type GeneralTransportPreset } from './components/RosterSection';
import { SummaryPanel } from './components/SummaryPanel';
import { TripInfoSection } from './components/TripInfoSection';
import { auth, signInWithGoogle, signOutUser } from './firebase';
import {
  loadCloudBusinessProfile,
  loadLocalBusinessProfile,
  saveCloudBusinessProfile,
  saveLocalBusinessProfile,
} from './services/businessProfileService';
import {
  clearLocalTrips,
  deleteCloudTrip,
  deleteLocalTrip,
  listCloudTrips,
  listLocalTrips,
  loadCloudTripState,
  saveCloudTrip,
  saveLocalTrip,
  toggleCloudTripArchive,
  toggleLocalTripArchive,
} from './services/tripArchiveService';
import { generateTripPdf } from './utils/pdfExport';
import {
  BusinessProfile,
  CostCategory,
  CostItem,
  GeneralRosterEntry,
  InfoSubTab,
  NavTab,
  QuickPreset,
  RosterEntry,
  SavedTripRecord,
  TripPlanState,
} from './types/trip';
import {
  addDaysToIsoDate,
  buildWhatsAppSummary,
  calculateCombinedRosterStats,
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
        generalRoster: parsed.generalRoster ?? base.generalRoster ?? [],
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

  // Firebase Auth & Archive state
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [archiveRecords, setArchiveRecords] = useState<SavedTripRecord[]>(() =>
    listLocalTrips()
  );
  const [localPendingCount, setLocalPendingCount] = useState<number>(
    () => listLocalTrips().length
  );
  const [archiveBusy, setArchiveBusy] = useState(false);
  const [activeRecordMeta, setActiveRecordMeta] = useState<{
    id: string;
    source: 'cloud' | 'local';
  } | null>(null);
  const [businessProfile, setBusinessProfile] = useState<BusinessProfile>(() =>
    loadLocalBusinessProfile()
  );
  const [profileBusy, setProfileBusy] = useState(false);
  const [fatalError, setFatalError] = useState<Error | null>(null);

  if (fatalError) {
    throw fatalError;
  }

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

  const surfaceFirestoreFailure = useCallback((error: unknown) => {
    if (error instanceof Error) {
      try {
        const parsed = JSON.parse(error.message) as { operationType?: string };
        if (parsed && parsed.operationType) {
          setFatalError(error);
          return;
        }
      } catch {
        // non-Firestore JSON error
      }
    }
    showToast('Gagal memproses operasi arsip. Coba lagi sebentar.');
  }, [showToast]);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setAuthUser(user);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Load archive records whenever auth state resolves
  const refreshArchiveList = useCallback(
    async (userOverride?: User | null) => {
      const targetUser = userOverride !== undefined ? userOverride : authUser;
      setLocalPendingCount(listLocalTrips().length);

      if (!targetUser) {
        setArchiveRecords(listLocalTrips());
        return;
      }

      setArchiveBusy(true);
      try {
        const cloudRows = await listCloudTrips(targetUser.uid);
        setArchiveRecords(cloudRows);
      } catch (err) {
        surfaceFirestoreFailure(err);
      } finally {
        setArchiveBusy(false);
      }
    },
    [authUser, surfaceFirestoreFailure]
  );

  useEffect(() => {
    if (!authReady) return;
    void refreshArchiveList(authUser);

    if (authUser) {
      void (async () => {
        try {
          const cloudProfile = await loadCloudBusinessProfile(authUser.uid);
          if (cloudProfile) {
            saveLocalBusinessProfile(cloudProfile);
            setBusinessProfile(cloudProfile);
          }
        } catch (err) {
          surfaceFirestoreFailure(err);
        }
      })();
    } else {
      setBusinessProfile(loadLocalBusinessProfile());
    }
  }, [authReady, authUser, refreshArchiveList, surfaceFirestoreFailure]);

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

  const handleAddGeneralRosterItem = useCallback(
    (preset: GeneralTransportPreset) => {
      const groupLabel =
        preset === 'flight'
          ? 'Pesawat - Kode Penerbangan'
          : preset === 'train'
          ? 'Kereta / Travel'
          : 'Bus 1 - Big Bus 50 Seat';
      const newEntry: GeneralRosterEntry = {
        id: uid(),
        participantName: '',
        transportGroup: groupLabel,
        seatOrRoom: '',
        phone: '',
        notes: 'Peserta',
      };
      setState((prev) => ({
        ...prev,
        generalRoster: [...(prev.generalRoster || []), newEntry],
      }));
    },
    []
  );

  const handleBulkAddGeneralRoster = useCallback(
    (names: string[], transportGroup: string) => {
      const maxEntries = 200;
      setState((prev) => {
        const current = prev.generalRoster || [];
        const remaining = Math.max(0, maxEntries - current.length);
        const batch: GeneralRosterEntry[] = names.slice(0, remaining).map((name) => ({
          id: uid(),
          participantName: name.slice(0, 120),
          transportGroup: transportGroup.slice(0, 140),
          seatOrRoom: '',
          phone: '',
          notes: 'Peserta',
        }));
        return {
          ...prev,
          generalRoster: [...current, ...batch],
        };
      });
      showToast(`${names.length} nama peserta berhasil ditambahkan ke manifest!`);
    },
    [showToast]
  );

  const handleUpdateGeneralRosterField = useCallback(
    (id: string, field: keyof GeneralRosterEntry, value: string) => {
      setState((prev) => ({
        ...prev,
        generalRoster: (prev.generalRoster || []).map((row) =>
          row.id === id ? { ...row, [field]: value } : row
        ),
      }));
    },
    []
  );

  const handleRemoveGeneralRosterItem = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      generalRoster: (prev.generalRoster || []).filter((row) => row.id !== id),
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
    const stats = calculateCombinedRosterStats(
      state.generalRoster,
      state.roster
    );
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
  }, [state.generalRoster, state.roster, state.freePax, showToast]);

  const handleLoadDemo = useCallback(() => {
    setState(getDemoState());
    setActiveRecordMeta(null);
    showToast('Contoh simulasi paket wisata Bandung dimuat!');
  }, [showToast]);

  const handleConfirmReset = useCallback(() => {
    const blankState = getBlankResetState();
    setState(blankState);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(blankState));
    } catch {
      // ignore storage quota errors
    }
    setActiveRecordMeta(null);
    setInfoSubTab('details');
    setIsResetModalOpen(false);
    showToast('Semua data rencana wisata berhasil dikosongkan.');
  }, [showToast]);

  // Archive / History Handlers
  const handleSignInGoogle = useCallback(async () => {
    setArchiveBusy(true);
    try {
      const signedInUser = await signInWithGoogle();
      showToast(`Masuk sebagai ${signedInUser.displayName || signedInUser.email}.`);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (
        code === 'auth/popup-closed-by-user' ||
        code === 'auth/cancelled-popup-request'
      ) {
        showToast('Proses masuk dibatalkan.');
      } else {
        showToast('Gagal masuk dengan Google. Periksa izin popup browser Anda.');
      }
    } finally {
      setArchiveBusy(false);
    }
  }, [showToast]);

  const handleSignOut = useCallback(async () => {
    setArchiveBusy(true);
    try {
      await signOutUser();
      setActiveRecordMeta(null);
      showToast('Anda keluar dari akun Google. Beralih ke arsip lokal.');
    } catch {
      showToast('Gagal keluar dari akun.');
    } finally {
      setArchiveBusy(false);
    }
  }, [showToast]);

  const handleSaveToArchive = useCallback(
    async (asNew: boolean) => {
      const useCloud = Boolean(authUser);
      const targetUpdateId =
        !asNew &&
        activeRecordMeta &&
        activeRecordMeta.source === (useCloud ? 'cloud' : 'local')
          ? activeRecordMeta.id
          : undefined;

      if (useCloud && authUser) {
        setArchiveBusy(true);
        try {
          const saved = await saveCloudTrip(authUser.uid, state, calc, {
            existingTripId: targetUpdateId,
          });
          setActiveRecordMeta({ id: saved.id, source: 'cloud' });
          await refreshArchiveList(authUser);
          showToast(
            targetUpdateId
              ? `"${saved.tripTitle}" berhasil diperbarui di arsip cloud!`
              : `"${saved.tripTitle}" tersimpan ke arsip cloud!`
          );
        } catch (err) {
          surfaceFirestoreFailure(err);
        } finally {
          setArchiveBusy(false);
        }
      } else {
        const nextList = saveLocalTrip(state, calc, {
          existingTripId: targetUpdateId,
        });
        setArchiveRecords(nextList);
        setLocalPendingCount(nextList.length);
        const savedRecord = targetUpdateId
          ? nextList.find((r) => r.id === targetUpdateId)
          : nextList[0];
        if (savedRecord) {
          setActiveRecordMeta({ id: savedRecord.id, source: 'local' });
          showToast(
            targetUpdateId
              ? `"${savedRecord.tripTitle}" diperbarui di arsip perangkat.`
              : `"${savedRecord.tripTitle}" disimpan ke arsip perangkat!`
          );
        }
      }
    },
    [authUser, activeRecordMeta, state, calc, refreshArchiveList, showToast, surfaceFirestoreFailure]
  );

  const handleLoadRecord = useCallback(
    async (record: SavedTripRecord) => {
      if (record.source === 'cloud') {
        setArchiveBusy(true);
        try {
          const loadedState = await loadCloudTripState(record);
          setState(loadedState);
          setActiveRecordMeta({ id: record.id, source: 'cloud' });
          handleSelectTab('info', 'details');
          showToast(`Paket "${record.tripTitle}" dimuat ke editor.`);
        } catch (err) {
          surfaceFirestoreFailure(err);
        } finally {
          setArchiveBusy(false);
        }
      } else if (record.snapshot) {
        setState(record.snapshot);
        setActiveRecordMeta({ id: record.id, source: 'local' });
        handleSelectTab('info', 'details');
        showToast(`Paket "${record.tripTitle}" dimuat ke editor.`);
      } else {
        showToast('Data detail paket tidak tersedia.');
      }
    },
    [handleSelectTab, showToast, surfaceFirestoreFailure]
  );

  const handleDuplicateRecord = useCallback(
    async (record: SavedTripRecord) => {
      if (record.source === 'cloud' && authUser) {
        setArchiveBusy(true);
        try {
          const sourceState = await loadCloudTripState(record);
          const dupState: TripPlanState = {
            ...sourceState,
            tripTitle: `Salinan - ${sourceState.tripTitle || record.tripTitle}`.slice(0, 155),
          };
          const dupCalc = calculateTripTotals(dupState);
          await saveCloudTrip(authUser.uid, dupState, dupCalc, {
            isArchived: false,
          });
          await refreshArchiveList(authUser);
          showToast(`Salinan "${record.tripTitle}" berhasil dibuat.`);
        } catch (err) {
          surfaceFirestoreFailure(err);
        } finally {
          setArchiveBusy(false);
        }
      } else if (record.snapshot) {
        const dupState: TripPlanState = {
          ...record.snapshot,
          tripTitle: `Salinan - ${record.snapshot.tripTitle || record.tripTitle}`.slice(0, 155),
        };
        const dupCalc = calculateTripTotals(dupState);
        const nextList = saveLocalTrip(dupState, dupCalc, { isArchived: false });
        setArchiveRecords(nextList);
        setLocalPendingCount(nextList.length);
        showToast(`Salinan "${record.tripTitle}" berhasil dibuat.`);
      }
    },
    [authUser, refreshArchiveList, showToast, surfaceFirestoreFailure]
  );

  const handleToggleArchive = useCallback(
    async (record: SavedTripRecord) => {
      const nextArchived = !record.isArchived;
      if (record.source === 'cloud' && authUser) {
        setArchiveBusy(true);
        try {
          await toggleCloudTripArchive(record.id, nextArchived);
          await refreshArchiveList(authUser);
          showToast(
            nextArchived
              ? `"${record.tripTitle}" dipindahkan ke arsip.`
              : `"${record.tripTitle}" dipulihkan ke daftar aktif.`
          );
        } catch (err) {
          surfaceFirestoreFailure(err);
        } finally {
          setArchiveBusy(false);
        }
      } else {
        const nextList = toggleLocalTripArchive(record.id, nextArchived);
        setArchiveRecords(nextList);
        showToast(
          nextArchived
            ? `"${record.tripTitle}" dipindahkan ke arsip.`
            : `"${record.tripTitle}" dipulihkan ke daftar aktif.`
        );
      }
    },
    [authUser, refreshArchiveList, showToast, surfaceFirestoreFailure]
  );

  const handleDeleteRecord = useCallback(
    async (record: SavedTripRecord) => {
      if (record.source === 'cloud' && authUser) {
        setArchiveBusy(true);
        try {
          await deleteCloudTrip(record.id);
          if (activeRecordMeta?.id === record.id) {
            setActiveRecordMeta(null);
          }
          await refreshArchiveList(authUser);
          showToast(`"${record.tripTitle}" dihapus dari arsip cloud.`);
        } catch (err) {
          surfaceFirestoreFailure(err);
        } finally {
          setArchiveBusy(false);
        }
      } else {
        const nextList = deleteLocalTrip(record.id);
        setArchiveRecords(nextList);
        setLocalPendingCount(nextList.length);
        if (activeRecordMeta?.id === record.id) {
          setActiveRecordMeta(null);
        }
        showToast(`"${record.tripTitle}" dihapus dari arsip perangkat.`);
      }
    },
    [authUser, activeRecordMeta, refreshArchiveList, showToast, surfaceFirestoreFailure]
  );

  const handleMigrateLocalToCloud = useCallback(async () => {
    if (!authUser) return;
    const locals = listLocalTrips();
    if (locals.length === 0) return;

    setArchiveBusy(true);
    try {
      for (const item of locals) {
        if (item.snapshot) {
          const itemCalc = calculateTripTotals(item.snapshot);
          await saveCloudTrip(authUser.uid, item.snapshot, itemCalc, {
            isArchived: item.isArchived,
          });
        }
      }
      clearLocalTrips();
      setLocalPendingCount(0);
      await refreshArchiveList(authUser);
      showToast(`${locals.length} arsip lokal berhasil disinkronkan ke cloud!`);
    } catch (err) {
      surfaceFirestoreFailure(err);
    } finally {
      setArchiveBusy(false);
    }
  }, [authUser, refreshArchiveList, showToast, surfaceFirestoreFailure]);

  const handleSaveBusinessProfile = useCallback(
    async (nextProfile: BusinessProfile) => {
      const savedLocal = saveLocalBusinessProfile(nextProfile);
      setBusinessProfile(savedLocal);

      if (authUser) {
        setProfileBusy(true);
        try {
          const savedCloud = await saveCloudBusinessProfile(authUser.uid, savedLocal);
          setBusinessProfile(savedCloud);
          showToast('Profil usaha disimpan & disinkronkan ke cloud!');
        } catch (err) {
          surfaceFirestoreFailure(err);
        } finally {
          setProfileBusy(false);
        }
      } else {
        showToast('Profil usaha disimpan di perangkat ini.');
      }
    },
    [authUser, showToast, surfaceFirestoreFailure]
  );

  const handleCopyWhatsApp = useCallback(async () => {
    const text = buildWhatsAppSummary(state, calc, businessProfile);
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
  }, [state, calc, businessProfile, showToast]);

  const handleDownloadPdf = useCallback(() => {
    try {
      const { filename } = generateTripPdf(state, calc, businessProfile);
      showToast(`File PDF berhasil diunduh (${filename}).`);
    } catch {
      showToast('Gagal membuat file PDF. Membuka pratinjau dokumen...');
      setIsPdfModalOpen(true);
    }
  }, [state, calc, businessProfile, showToast]);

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
        archiveCount={archiveRecords.length}
      />

      {/* Main Content */}
      <main className="no-print flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6 pb-24 md:pb-12">
        <WorkspaceToolbar
          isDark={isDark}
          onToggleTheme={() => setIsDark((prev) => !prev)}
          onLoadDemo={handleLoadDemo}
          onOpenReset={() => setIsResetModalOpen(true)}
          onQuickSaveArchive={() => void handleSaveToArchive(false)}
          onOpenArchive={() => handleSelectTab('archive')}
          onOpenSettings={() => handleSelectTab('settings')}
          isSettingsActive={activeTab === 'settings'}
          archiveCount={archiveRecords.length}
          perPaxPrice={calc.finalPerPax}
          payingPax={calc.payingPax}
          onOpenSummary={() => handleSelectTab('summary')}
        />

        {activeTab === 'summary' ? (
          <SummaryPanel
            state={state}
            calc={calc}
            businessProfile={businessProfile}
            variant="full"
            onCopyWhatsApp={handleCopyWhatsApp}
            onExportPdf={handleOpenPdfModal}
            onPrevStep={() => handleSelectTab('commission')}
            onNavigateTab={handleSelectTab}
          />
        ) : activeTab === 'archive' ? (
          <ArchiveSection
            currentState={state}
            currentCalc={calc}
            records={archiveRecords}
            activeRecordId={activeRecordMeta?.id ?? null}
            activeRecordSource={activeRecordMeta?.source ?? null}
            user={authUser}
            authReady={authReady}
            isBusy={archiveBusy}
            localPendingCount={localPendingCount}
            onSignInGoogle={() => void handleSignInGoogle()}
            onSignOut={() => void handleSignOut()}
            onRefresh={() => void refreshArchiveList()}
            onSaveCurrent={(asNew) => void handleSaveToArchive(asNew)}
            onLoadRecord={(rec) => void handleLoadRecord(rec)}
            onDuplicateRecord={(rec) => void handleDuplicateRecord(rec)}
            onToggleArchive={(rec) => void handleToggleArchive(rec)}
            onDeleteRecord={(rec) => void handleDeleteRecord(rec)}
            onMigrateLocalToCloud={() => void handleMigrateLocalToCloud()}
            onBackToEditor={() => handleSelectTab('info')}
          />
        ) : activeTab === 'settings' ? (
          <BusinessProfileSection
            profile={businessProfile}
            user={authUser}
            authReady={authReady}
            isBusy={profileBusy}
            onSignInGoogle={() => void handleSignInGoogle()}
            onSaveProfile={(next) => void handleSaveBusinessProfile(next)}
            onBackToEditor={() => handleSelectTab('info')}
            onShowToast={showToast}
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
                  generalRoster={state.generalRoster || []}
                  roster={state.roster || []}
                  onAddGeneralRosterItem={handleAddGeneralRosterItem}
                  onBulkAddGeneralRoster={handleBulkAddGeneralRoster}
                  onUpdateGeneralRosterField={handleUpdateGeneralRosterField}
                  onRemoveGeneralRosterItem={handleRemoveGeneralRosterItem}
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
                businessProfile={businessProfile}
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
        rosterCount={(state.generalRoster || []).length + (state.roster || []).length}
        archiveCount={archiveRecords.length}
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
        businessProfile={businessProfile}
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
      <PrintReport
        state={state}
        calc={calc}
        businessProfile={businessProfile}
      />
    </div>
  );
}
