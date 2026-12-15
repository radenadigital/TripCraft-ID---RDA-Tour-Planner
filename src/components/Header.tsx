import React from 'react';
import { Archive, Building2, FileDown, Moon, RotateCcw, Save, Settings, Sparkles, Sun } from 'lucide-react';
import { NavTab } from '../types/trip';
import { formatRupiah } from '../utils/tripUtils';

interface HeaderProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onExportPdf: () => void;
  archiveCount?: number;
}

const NAV_ITEMS: { id: NavTab; label: string }[] = [
  { id: 'info', label: 'Info Trip' },
  { id: 'budget', label: 'Rincian Biaya' },
  { id: 'roster', label: 'Rombongan' },
  { id: 'commission', label: 'Panitia/Survey' },
  { id: 'summary', label: 'Ringkasan' },
  { id: 'archive', label: 'Arsip' },
];

export const Header: React.FC<HeaderProps> = React.memo(
  ({ activeTab, onSelectTab, onExportPdf, archiveCount = 0 }) => {
    return (
      <header className="no-print sticky top-0 z-30 h-14 bg-[#FFFBF2]/95 dark:bg-[#1E050B]/95 backdrop-blur-md border-b border-amber-300/75 dark:border-amber-500/25">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-2 md:gap-4 lg:gap-6">
          {/* Zone 1: Single-line Brand Wordmark */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              onSelectTab('info');
            }}
            className="text-xs sm:text-sm lg:text-base xl:text-lg font-extrabold tracking-tight text-[#6E1223] dark:text-amber-50 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded-md"
          >
            TripCraft <span className="text-amber-600 dark:text-amber-400">ID</span>{' '}
            <span className="font-bold text-stone-700 dark:text-amber-200/90">- RDA Tour Planner</span>
          </a>

          {/* Zone 2: Single-line Navigation Links */}
          <nav
            aria-label="Navigasi utama"
            className="hidden md:flex items-center gap-2.5 lg:gap-5 h-full"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative h-full inline-flex items-center gap-1 text-xs lg:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded-md px-1 ${
                    isActive
                      ? 'text-[#7A1326] dark:text-amber-400'
                      : 'text-stone-600 dark:text-amber-100/75 hover:text-[#7A1326] dark:hover:text-amber-200'
                  }`}
                >
                  <span>{item.label}</span>
                  {item.id === 'archive' && archiveCount > 0 && (
                    <span className="tabular-nums text-[11px] opacity-80">
                      ({archiveCount})
                    </span>
                  )}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0 inset-x-0 h-0.5 bg-gradient-to-r from-[#7A1326] to-amber-500 dark:from-amber-400 dark:to-yellow-400 rounded-full"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Settings Icon (sm+) + Primary Action */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onSelectTab('settings')}
              title="Pengaturan Profil Usaha"
              aria-label="Pengaturan Profil Usaha"
              aria-current={activeTab === 'settings' ? 'page' : undefined}
              className={`hidden sm:inline-flex items-center justify-center min-h-[40px] min-w-[40px] px-2.5 rounded-xl border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                activeTab === 'settings'
                  ? 'bg-[#7A1326] text-amber-50 border-[#7A1326] dark:bg-amber-500 dark:text-[#28060D] dark:border-amber-400'
                  : 'bg-[#FFF3DC]/70 dark:bg-[#2F0811] text-[#6E1223] dark:text-amber-200 border-amber-300/80 dark:border-amber-500/30 hover:bg-[#F7EEDB] dark:hover:bg-[#3F0B18]'
              }`}
            >
              <Settings className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onExportPdf}
              className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 min-h-[40px] rounded-xl text-xs sm:text-sm font-semibold bg-gradient-to-r from-[#7A1326] to-[#5B0D1B] hover:from-[#8D172D] hover:to-[#6E1223] dark:from-amber-500 dark:to-yellow-500 dark:hover:from-amber-400 dark:hover:to-yellow-400 text-amber-50 dark:text-[#28060D] border border-amber-400/40 dark:border-amber-300 active:scale-[0.98] transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#1E050B]"
            >
              <FileDown className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Simpan PDF</span>
            </button>
          </div>
        </div>
      </header>
    );
  }
);

Header.displayName = 'Header';

interface WorkspaceToolbarProps {
  isDark: boolean;
  onToggleTheme: () => void;
  onLoadDemo: () => void;
  onOpenReset: () => void;
  onQuickSaveArchive: () => void;
  onOpenArchive: () => void;
  onOpenSettings: () => void;
  isSettingsActive: boolean;
  archiveCount: number;
  perPaxPrice: number;
  payingPax: number;
  onOpenSummary: () => void;
}

export const WorkspaceToolbar: React.FC<WorkspaceToolbarProps> = React.memo(
  ({
    isDark,
    onToggleTheme,
    onLoadDemo,
    onOpenReset,
    onQuickSaveArchive,
    onOpenArchive,
    onOpenSettings,
    isSettingsActive,
    archiveCount,
    perPaxPrice,
    payingPax,
    onOpenSummary,
  }) => {
    return (
      <div className="no-print mb-6 pb-4 border-b border-amber-400/25 flex flex-wrap items-center justify-between gap-3">
        {/* Mobile & Tablet Live Price Preview + Desktop Context */}
        <div className="flex items-center gap-4 min-w-0">
          <button
            type="button"
            onClick={onOpenSummary}
            className="lg:hidden text-left min-h-[44px] flex flex-col justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded-lg"
          >
            <span className="text-xs text-amber-200/85">
              Estimasi biaya ({payingPax} peserta)
            </span>
            <span className="text-lg font-extrabold text-amber-300 tabular-nums">
              {formatRupiah(perPaxPrice)}{' '}
              <span className="text-xs font-medium text-amber-100/80">/ org</span>
            </span>
          </button>

          <div className="hidden lg:block">
            <h1 className="text-lg font-bold text-amber-50">
              Kalkulator Paket Wisata Rombongan
            </h1>
            <p className="text-sm text-amber-100/80">
              Susun anggaran transportasi, akomodasi, tiket, konsumsi, dan biaya per peserta secara transparan.
            </p>
          </div>
        </div>

        {/* Workspace Actions */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={onQuickSaveArchive}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[44px] rounded-xl text-xs sm:text-sm font-semibold bg-[#5C0E1D] dark:bg-[#3A0B16] text-amber-100 border border-amber-400/40 hover:bg-[#731225] dark:hover:bg-[#4C0F1D] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            <Save className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
            <span>Simpan ke Arsip</span>
          </button>

          <button
            type="button"
            onClick={onOpenArchive}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[44px] rounded-xl text-xs sm:text-sm font-medium bg-[#420914]/85 dark:bg-[#2A070F] text-amber-50 border border-amber-400/35 hover:bg-[#570D1C] dark:hover:bg-[#3A0B16] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            <Archive className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
            <span>Riwayat</span>
            {archiveCount > 0 && (
              <span className="tabular-nums text-amber-300 font-bold">
                ({archiveCount})
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[44px] rounded-xl text-xs sm:text-sm font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
              isSettingsActive
                ? 'bg-amber-400 text-[#2E060F] border-amber-300 font-semibold'
                : 'bg-[#420914]/85 dark:bg-[#2A070F] text-amber-50 border-amber-400/35 hover:bg-[#570D1C] dark:hover:bg-[#3A0B16]'
            }`}
          >
            <Building2
              className={`w-4 h-4 shrink-0 ${isSettingsActive ? 'text-[#2E060F]' : 'text-amber-300'}`}
              aria-hidden="true"
            />
            <span>Profil Usaha</span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
            className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[44px] rounded-xl text-xs sm:text-sm font-medium bg-[#420914]/85 dark:bg-[#2A070F] text-amber-50 border border-amber-400/35 hover:bg-[#570D1C] dark:hover:bg-[#3A0B16] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            {isDark ? (
              <>
                <Sun className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
                <span>Terang</span>
              </>
            ) : (
              <>
                <Moon className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
                <span>Gelap</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onLoadDemo}
            className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[44px] rounded-xl text-xs sm:text-sm font-semibold bg-gradient-to-r from-amber-400 to-yellow-500 text-[#330610] border border-amber-300 hover:from-amber-300 hover:to-yellow-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
          >
            <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Isi Contoh</span>
          </button>

          <button
            type="button"
            onClick={onOpenReset}
            className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[44px] rounded-xl text-xs sm:text-sm font-medium bg-[#420914]/85 dark:bg-[#2A070F] text-amber-100 border border-amber-400/30 hover:text-rose-200 hover:border-rose-400/60 hover:bg-[#570D1C] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
          >
            <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Reset</span>
          </button>
        </div>
      </div>
    );
  }
);

WorkspaceToolbar.displayName = 'WorkspaceToolbar';
