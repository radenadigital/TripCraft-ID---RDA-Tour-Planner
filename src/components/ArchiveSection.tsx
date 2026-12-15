import React, { useMemo, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  Calendar,
  Cloud,
  CopyPlus,
  FolderOpen,
  HardDrive,
  History,
  Loader2,
  LogIn,
  LogOut,
  MapPin,
  RefreshCw,
  Save,
  Search,
  Trash2,
  UploadCloud,
  Users,
} from 'lucide-react';
import { User } from 'firebase/auth';
import {
  ArchiveFilter,
  SavedTripRecord,
  TripCalculation,
  TripPlanState,
} from '../types/trip';
import { formatIndoDate, formatRupiah } from '../utils/tripUtils';

interface ArchiveSectionProps {
  currentState: TripPlanState;
  currentCalc: TripCalculation;
  records: SavedTripRecord[];
  activeRecordId: string | null;
  activeRecordSource: 'cloud' | 'local' | null;
  user: User | null;
  authReady: boolean;
  isBusy: boolean;
  localPendingCount: number;
  onSignInGoogle: () => void;
  onSignOut: () => void;
  onRefresh: () => void;
  onSaveCurrent: (asNew: boolean) => void;
  onLoadRecord: (record: SavedTripRecord) => void;
  onDuplicateRecord: (record: SavedTripRecord) => void;
  onToggleArchive: (record: SavedTripRecord) => void;
  onDeleteRecord: (record: SavedTripRecord) => void;
  onMigrateLocalToCloud: () => void;
  onBackToEditor: () => void;
}

function formatSavedTimestamp(ms: number): string {
  if (!ms) return '-';
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date(ms));
  } catch {
    return '-';
  }
}

export const ArchiveSection: React.FC<ArchiveSectionProps> = ({
  currentState,
  currentCalc,
  records,
  activeRecordId,
  activeRecordSource,
  user,
  authReady,
  isBusy,
  localPendingCount,
  onSignInGoogle,
  onSignOut,
  onRefresh,
  onSaveCurrent,
  onLoadRecord,
  onDuplicateRecord,
  onToggleArchive,
  onDeleteRecord,
  onMigrateLocalToCloud,
  onBackToEditor,
}) => {
  const [filter, setFilter] = useState<ArchiveFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const counts = useMemo(() => {
    let active = 0;
    let archived = 0;
    records.forEach((r) => {
      if (r.isArchived) archived += 1;
      else active += 1;
    });
    return { all: records.length, active, archived };
  }, [records]);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return records.filter((rec) => {
      if (filter === 'active' && rec.isArchived) return false;
      if (filter === 'archived' && !rec.isArchived) return false;
      if (!q) return true;
      return (
        rec.tripTitle.toLowerCase().includes(q) ||
        rec.tripDestination.toLowerCase().includes(q)
      );
    });
  }, [records, filter, searchQuery]);

  const activeLinkedRecord = useMemo(
    () =>
      activeRecordId && activeRecordSource === (user ? 'cloud' : 'local')
        ? records.find((r) => r.id === activeRecordId) ?? null
        : null,
    [records, activeRecordId, activeRecordSource, user]
  );

  return (
    <div className="space-y-6">
      {/* Header & Quick Save Workspace Card */}
      <section className="bg-[#FFFDF8] dark:bg-[#24060D] border border-amber-200/80 dark:border-amber-500/25 rounded-2xl p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-5 border-b border-amber-200/70 dark:border-amber-500/20">
          <div>
            <div className="flex items-center gap-2.5 text-[#7A1326] dark:text-amber-400 mb-1">
              <History className="w-5 h-5 shrink-0" aria-hidden="true" />
              <h2 className="text-lg sm:text-xl font-extrabold tracking-tight text-[#6E1223] dark:text-amber-50">
                Arsip &amp; History Paket Wisata
              </h2>
            </div>
            <p className="text-sm text-stone-600 dark:text-amber-100/75">
              Simpan snapshot rencana perjalanan saat ini, buka kembali riwayat sebelumnya, atau arsipkan paket yang telah selesai.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {activeLinkedRecord ? (
              <>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => onSaveCurrent(false)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl text-sm font-semibold bg-gradient-to-r from-[#7A1326] to-[#5B0D1B] hover:from-[#8D172D] hover:to-[#6E1223] dark:from-amber-500 dark:to-yellow-500 dark:hover:from-amber-400 dark:hover:to-yellow-400 text-amber-50 dark:text-[#28060D] border border-amber-400/40 disabled:opacity-60 transition-all cursor-pointer whitespace-nowrap"
                >
                  {isBusy ? (
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                  ) : (
                    <Save className="w-4 h-4 shrink-0" aria-hidden="true" />
                  )}
                  <span>Perbarui Paket Ini</span>
                </button>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => onSaveCurrent(true)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl text-sm font-semibold bg-amber-50 dark:bg-[#330812] text-[#7A1326] dark:text-amber-200 border border-amber-300 dark:border-amber-500/35 hover:bg-amber-100 dark:hover:bg-[#440B18] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <CopyPlus className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Simpan Sebagai Baru</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                disabled={isBusy}
                onClick={() => onSaveCurrent(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl text-sm font-semibold bg-gradient-to-r from-[#7A1326] to-[#5B0D1B] hover:from-[#8D172D] hover:to-[#6E1223] dark:from-amber-500 dark:to-yellow-500 dark:hover:from-amber-400 dark:hover:to-yellow-400 text-amber-50 dark:text-[#28060D] border border-amber-400/40 disabled:opacity-60 transition-all cursor-pointer whitespace-nowrap"
              >
                {isBusy ? (
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                ) : (
                  <Save className="w-4 h-4 shrink-0" aria-hidden="true" />
                )}
                <span>Simpan Paket Saat Ini ke Arsip</span>
              </button>
            )}
          </div>
        </div>

        {/* Active Draft Summary Strip */}
        <div className="mt-4 p-4 rounded-xl bg-amber-50/75 dark:bg-[#190409]/70 border border-amber-200/80 dark:border-amber-500/20 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="min-w-0">
            <div className="text-xs font-semibold uppercase tracking-wider text-[#7A1326] dark:text-amber-400 mb-0.5">
              {activeLinkedRecord
                ? `Sedang Mengedit: ${activeLinkedRecord.tripTitle}`
                : 'Draf Aktif di Editor'}
            </div>
            <div className="text-sm sm:text-base font-bold text-stone-900 dark:text-amber-50 truncate">
              {currentState.tripTitle.trim() || 'Rencana Paket Wisata (Belum Berjudul)'}
            </div>
            <div className="text-xs text-stone-600 dark:text-amber-100/75 mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1">
              <span>{currentState.tripDestination.trim() || 'Destinasi belum diisi'}</span>
              <span>•</span>
              <span className="tabular-nums">{currentCalc.payingPax} peserta bayar</span>
              <span>•</span>
              <span className="tabular-nums font-semibold text-[#7A1326] dark:text-amber-300">
                {formatRupiah(currentCalc.finalPerPax)} / org
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onBackToEditor}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[44px] rounded-xl text-xs sm:text-sm font-semibold border border-stone-300 dark:border-amber-500/30 text-stone-700 dark:text-amber-100 hover:bg-white dark:hover:bg-[#2F0811] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Kembali ke Editor
          </button>
        </div>

        {/* Sync / Account Bar */}
        <div className="mt-4 pt-4 border-t border-amber-200/70 dark:border-amber-500/20 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          {!authReady ? (
            <div className="flex items-center gap-2 text-xs sm:text-sm text-stone-500 dark:text-amber-100/70">
              <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
              <span>Memeriksa status sinkronisasi akun...</span>
            </div>
          ) : user ? (
            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-emerald-800 dark:text-emerald-300">
                <Cloud className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Sinkron Cloud Aktif</span>
              </div>
              <span className="text-xs sm:text-sm text-stone-600 dark:text-amber-100/80">
                {user.displayName || user.email}
              </span>
            </div>
          ) : (
            <div className="flex items-start sm:items-center gap-2.5 text-xs sm:text-sm text-stone-600 dark:text-amber-100/80">
              <HardDrive className="w-4 h-4 mt-0.5 sm:mt-0 text-amber-600 dark:text-amber-400 shrink-0" aria-hidden="true" />
              <span>
                Mode Perangkat Lokal aktif. Masuk dengan Google untuk menyimpan arsip secara online &amp; lintas perangkat.
              </span>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {user && localPendingCount > 0 && (
              <button
                type="button"
                disabled={isBusy}
                onClick={onMigrateLocalToCloud}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[44px] rounded-xl text-xs sm:text-sm font-semibold bg-amber-100 dark:bg-amber-500/15 text-[#7A1326] dark:text-amber-300 border border-amber-300 dark:border-amber-500/35 hover:bg-amber-200/70 dark:hover:bg-amber-500/25 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
              >
                <UploadCloud className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Unggah {localPendingCount} Arsip Lokal</span>
              </button>
            )}

            {user ? (
              <>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={onRefresh}
                  className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[44px] rounded-xl text-xs sm:text-sm font-medium border border-stone-300 dark:border-amber-500/30 text-stone-700 dark:text-amber-100 hover:bg-stone-100 dark:hover:bg-[#330812] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <RefreshCw className={`w-4 h-4 shrink-0 ${isBusy ? 'animate-spin' : ''}`} aria-hidden="true" />
                  <span>Segarkan</span>
                </button>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={onSignOut}
                  className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[44px] rounded-xl text-xs sm:text-sm font-medium border border-stone-300 dark:border-amber-500/30 text-stone-700 dark:text-amber-100 hover:text-rose-700 dark:hover:text-rose-300 hover:border-rose-300 dark:hover:border-rose-500/40 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Keluar</span>
                </button>
              </>
            ) : (
              authReady && (
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={onSignInGoogle}
                  className="inline-flex items-center gap-2 px-4 py-2 min-h-[44px] rounded-xl text-xs sm:text-sm font-semibold bg-white dark:bg-[#330812] text-[#6E1223] dark:text-amber-200 border border-amber-300 dark:border-amber-500/40 hover:bg-amber-50 dark:hover:bg-[#440B18] shadow-xs transition-colors cursor-pointer whitespace-nowrap"
                >
                  <LogIn className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Masuk dengan Google</span>
                </button>
              )
            )}
          </div>
        </div>
      </section>

      {/* Filter & Search Toolbar */}
      <section className="bg-[#FFFDF8] dark:bg-[#24060D] border border-amber-200/80 dark:border-amber-500/25 rounded-2xl p-4 sm:p-5 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Filter arsip paket">
            {(
              [
                { id: 'all', label: 'Semua', count: counts.all },
                { id: 'active', label: 'Aktif', count: counts.active },
                { id: 'archived', label: 'Diarsipkan', count: counts.archived },
              ] as { id: ArchiveFilter; label: string; count: number }[]
            ).map((tab) => {
              const selected = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setFilter(tab.id)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 min-h-[44px] rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    selected
                      ? 'bg-[#7A1326] dark:bg-amber-500 text-amber-50 dark:text-[#28060D]'
                      : 'bg-amber-50/70 dark:bg-[#190409] text-stone-700 dark:text-amber-100/80 border border-amber-200/70 dark:border-amber-500/20 hover:bg-amber-100/80 dark:hover:bg-[#330812]'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span className="tabular-nums opacity-85">({tab.count})</span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-72">
            <Search
              className="w-4 h-4 text-stone-400 dark:text-amber-300/60 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari judul atau tujuan..."
              aria-label="Cari paket di arsip"
              className="w-full min-h-[44px] pl-10 pr-3.5 py-2 rounded-xl text-sm bg-white dark:bg-[#190409] border border-stone-300 dark:border-amber-500/30 text-stone-900 dark:text-amber-50 placeholder:text-stone-400 dark:placeholder:text-amber-200/40 focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>
        </div>

        {/* List of Saved Trips */}
        <div className="mt-5">
          {filteredRecords.length === 0 ? (
            <div className="py-12 px-4 text-center rounded-xl border border-dashed border-amber-300/80 dark:border-amber-500/25 bg-amber-50/30 dark:bg-[#190409]/40">
              <Archive
                className="w-10 h-10 mx-auto text-amber-600/70 dark:text-amber-400/70 mb-3"
                aria-hidden="true"
              />
              <h3 className="text-base font-bold text-[#6E1223] dark:text-amber-50 mb-1">
                {records.length === 0
                  ? 'Belum Ada Paket Tersimpan di Arsip'
                  : 'Tidak Ada Paket yang Cocok'}
              </h3>
              <p className="text-sm text-stone-600 dark:text-amber-100/70 max-w-md mx-auto">
                {records.length === 0
                  ? 'Klik tombol "Simpan Paket Saat Ini ke Arsip" di atas untuk menyimpan rancangan perjalanan pertama Anda.'
                  : 'Coba ubah filter status atau kata kunci pencarian Anda.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredRecords.map((rec) => {
                const isActiveInEditor = rec.id === activeRecordId;
                const isConfirmingDelete = confirmDeleteId === rec.id;

                return (
                  <article
                    key={rec.id}
                    className={`rounded-2xl p-4 sm:p-5 border transition-colors flex flex-col justify-between gap-4 ${
                      isActiveInEditor
                        ? 'bg-amber-50/70 dark:bg-[#2F0811] border-[#7A1326]/50 dark:border-amber-400/60'
                        : 'bg-white dark:bg-[#190409]/85 border-amber-200/80 dark:border-amber-500/20'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold border ${
                              rec.isArchived
                                ? 'bg-stone-100 dark:bg-stone-800/70 text-stone-600 dark:text-stone-300 border-stone-300 dark:border-stone-600'
                                : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-700/50'
                            }`}
                          >
                            {rec.isArchived ? 'Diarsipkan' : 'Aktif'}
                          </span>
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium border border-amber-200 dark:border-amber-500/25 text-stone-600 dark:text-amber-200/80">
                            {rec.source === 'cloud' ? (
                              <>
                                <Cloud className="w-3 h-3" aria-hidden="true" />
                                <span>Cloud</span>
                              </>
                            ) : (
                              <>
                                <HardDrive className="w-3 h-3" aria-hidden="true" />
                                <span>Lokal</span>
                              </>
                            )}
                          </span>
                          {isActiveInEditor && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold bg-[#7A1326] dark:bg-amber-500 text-amber-50 dark:text-[#28060D]">
                              Sedang Dibuka
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] text-stone-500 dark:text-amber-200/60 tabular-nums whitespace-nowrap">
                          {formatSavedTimestamp(rec.updatedAtMs)}
                        </span>
                      </div>

                      <h3 className="text-base font-extrabold text-[#6E1223] dark:text-amber-50 leading-snug mb-1.5">
                        {rec.tripTitle}
                      </h3>

                      <div className="space-y-1 text-xs sm:text-sm text-stone-600 dark:text-amber-100/75">
                        <div className="flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-[#7A1326] dark:text-amber-400 shrink-0" aria-hidden="true" />
                          <span className="truncate">
                            {rec.tripDestination || 'Destinasi belum diisi'}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                          <span className="inline-flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-[#7A1326] dark:text-amber-400 shrink-0" aria-hidden="true" />
                            <span>
                              {rec.tripDate
                                ? formatIndoDate(rec.tripDate, 'short')
                                : 'Tanggal fleksibel'}
                              {rec.tripDays > 1 && rec.tripEndDate
                                ? ` – ${formatIndoDate(rec.tripEndDate, 'short')}`
                                : ''}
                            </span>
                          </span>
                          <span className="tabular-nums text-xs text-stone-500 dark:text-amber-200/70">
                            ({rec.tripDays}H {rec.tripNights}M)
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 tabular-nums">
                          <Users className="w-3.5 h-3.5 text-[#7A1326] dark:text-amber-400 shrink-0" aria-hidden="true" />
                          <span>
                            {rec.payingPax} peserta bayar
                            {rec.freePax > 0 ? ` + ${rec.freePax} panitia` : ''}
                          </span>
                          <span className="text-stone-400 dark:text-amber-500/40">•</span>
                          <span>
                            {rec.itemCount} pos biaya · {rec.routeCount} rute · {rec.rosterCount} armada
                          </span>
                        </div>
                      </div>

                      {/* Financial KPI Strip */}
                      <div className="mt-3 pt-3 border-t border-amber-200/70 dark:border-amber-500/20 grid grid-cols-2 gap-3">
                        <div>
                          <div className="text-[11px] text-stone-500 dark:text-amber-200/65">
                            Total Anggaran
                          </div>
                          <div className="text-sm sm:text-base font-extrabold text-stone-900 dark:text-amber-50 tabular-nums">
                            {formatRupiah(rec.finalGrandTotal)}
                          </div>
                        </div>
                        <div>
                          <div className="text-[11px] text-stone-500 dark:text-amber-200/65">
                            Estimasi Biaya / Peserta
                          </div>
                          <div className="text-sm sm:text-base font-extrabold text-[#7A1326] dark:text-amber-400 tabular-nums">
                            {formatRupiah(rec.finalPerPax)}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Action Controls */}
                    <div className="pt-2 border-t border-amber-200/60 dark:border-amber-500/15 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => onLoadRecord(rec)}
                        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[44px] rounded-xl text-xs sm:text-sm font-semibold bg-[#7A1326] hover:bg-[#8D172D] dark:bg-amber-500 dark:hover:bg-amber-400 text-amber-50 dark:text-[#28060D] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap flex-1 sm:flex-initial"
                      >
                        <FolderOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Muat ke Editor</span>
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => onDuplicateRecord(rec)}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[44px] rounded-xl text-xs sm:text-sm font-medium border border-stone-300 dark:border-amber-500/30 text-stone-700 dark:text-amber-100 hover:bg-stone-100 dark:hover:bg-[#330812] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <CopyPlus className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Duplikat</span>
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => onToggleArchive(rec)}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[44px] rounded-xl text-xs sm:text-sm font-medium border border-stone-300 dark:border-amber-500/30 text-stone-700 dark:text-amber-100 hover:bg-stone-100 dark:hover:bg-[#330812] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        {rec.isArchived ? (
                          <>
                            <ArchiveRestore className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span>Pulihkan</span>
                          </>
                        ) : (
                          <>
                            <Archive className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span>Arsipkan</span>
                          </>
                        )}
                      </button>

                      {isConfirmingDelete ? (
                        <div className="inline-flex items-center gap-1.5 ml-auto">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => {
                              setConfirmDeleteId(null);
                              onDeleteRecord(rec);
                            }}
                            className="inline-flex items-center gap-1 px-3 py-2 min-h-[44px] rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white transition-colors cursor-pointer whitespace-nowrap"
                          >
                            Hapus Permanen
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="inline-flex items-center px-2.5 py-2 min-h-[44px] rounded-xl text-xs font-medium border border-stone-300 dark:border-amber-500/30 text-stone-600 dark:text-amber-100 cursor-pointer whitespace-nowrap"
                          >
                            Batal
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setConfirmDeleteId(rec.id)}
                          aria-label={`Hapus ${rec.tripTitle}`}
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[44px] rounded-xl text-xs sm:text-sm font-medium border border-stone-300 dark:border-amber-500/30 text-stone-600 dark:text-amber-100/80 hover:text-rose-700 dark:hover:text-rose-300 hover:border-rose-300 dark:hover:border-rose-500/40 transition-colors cursor-pointer whitespace-nowrap ml-auto"
                        >
                          <Trash2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>Hapus</span>
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
