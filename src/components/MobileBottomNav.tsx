import React from 'react';
import { Archive, Calculator, Compass, FileText, Percent, Users } from 'lucide-react';
import { NavTab } from '../types/trip';

interface MobileBottomNavProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  itemCount: number;
  rosterCount: number;
  archiveCount?: number;
}

const MOBILE_TABS: {
  id: NavTab;
  label: string;
  Icon: React.FC<{ className?: string }>;
}[] = [
  { id: 'info', label: 'Info', Icon: Compass },
  { id: 'budget', label: 'Biaya', Icon: Calculator },
  { id: 'roster', label: 'Grup', Icon: Users },
  { id: 'commission', label: 'Panitia', Icon: Percent },
  { id: 'summary', label: 'Hasil', Icon: FileText },
  { id: 'archive', label: 'Arsip', Icon: Archive },
];

export const MobileBottomNav: React.FC<MobileBottomNavProps> = React.memo(
  ({ activeTab, onSelectTab, itemCount, rosterCount, archiveCount = 0 }) => {
    return (
      <nav
        aria-label="Navigasi seluler"
        className="no-print md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#FFFBF2]/95 dark:bg-[#1E050B]/95 backdrop-blur-md border-t border-amber-300/75 dark:border-amber-500/25 pb-safe"
      >
        <div className="grid grid-cols-6 h-16 max-w-lg mx-auto">
          {MOBILE_TABS.map(({ id, label, Icon }) => {
            const isActive = activeTab === id;
            const badgeCount =
              id === 'budget'
                ? itemCount
                : id === 'roster'
                ? rosterCount
                : id === 'archive'
                ? archiveCount
                : 0;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectTab(id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative flex flex-col items-center justify-center min-h-[44px] min-w-[44px] px-0.5 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-amber-500 ${
                  isActive
                    ? 'text-[#7A1326] dark:text-amber-400'
                    : 'text-stone-500 dark:text-amber-100/65 hover:text-[#7A1326] dark:hover:text-amber-200'
                }`}
              >
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute top-0 w-7 h-0.5 bg-gradient-to-r from-[#7A1326] to-amber-500 dark:from-amber-400 dark:to-yellow-400 rounded-full"
                  />
                )}
                <div className="relative flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                  {badgeCount > 0 && (
                    <span className="ml-0.5 text-[10px] font-bold tabular-nums text-amber-700 dark:text-amber-300">
                      {badgeCount}
                    </span>
                  )}
                </div>
                <span className="text-[10px] sm:text-[11px] font-semibold tracking-tight mt-1 whitespace-nowrap">
                  {label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    );
  }
);

MobileBottomNav.displayName = 'MobileBottomNav';
