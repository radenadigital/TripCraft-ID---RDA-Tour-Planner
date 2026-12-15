import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowLeftRight,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  Clock,
  Copy,
  CopyPlus,
  Flag,
  MapPin,
  Navigation,
  Plus,
  Route,
  Trash2,
  Undo2,
} from 'lucide-react';
import { RouteDirection, TravelRouteOption } from '../types/trip';
import { formatRouteChain, uid } from '../utils/tripUtils';

interface RoutePlannerProps {
  tripDestination: string;
  routes: TravelRouteOption[];
  onUpdateRoutes: (next: TravelRouteOption[]) => void;
  onShowToast: (msg: string) => void;
}

const ROUTE_PRESETS: {
  label: string;
  namePrefix: string;
  roadCondition: string;
  notes: string;
}[] = [
  {
    label: 'Jalur Tol & Arteri',
    namePrefix: 'Jalur Tol & Arteri Utama',
    roadCondition: 'Jalan tol & arteri lebar, aman untuk bus besar / konvoi',
    notes: 'Prioritas kecepatan & kenyamanan perjalanan rombongan.',
  },
  {
    label: 'Jalur Pegunungan / Wisata',
    namePrefix: 'Alternatif Jalur Wisata / Pegunungan',
    roadCondition: 'Jalan berkelok & menanjak, cek kesiapan rem dan tenaga kendaraan',
    notes: 'Pemandangan alam lebih indah; hindari saat hujan deras atau malam hari.',
  },
  {
    label: 'Jalur Non-Tol / Pesisir',
    namePrefix: 'Alternatif Jalur Non-Tol / Pesisir',
    roadCondition: 'Jalan provinsi 2 arah, waspada pasar tumpah & persimpangan',
    notes: 'Opsi cadangan hemat tol atau saat jalur tol utama macet total.',
  },
];

function getRouteDirection(route: TravelRouteOption): RouteDirection {
  return route.direction ?? 'departure';
}

interface RouteCardProps {
  route: TravelRouteOption;
  altNumber: number | null;
  direction: RouteDirection;
  onUpdateField: <K extends keyof TravelRouteOption>(
    id: string,
    field: K,
    value: TravelRouteOption[K]
  ) => void;
  onSetPrimary: (id: string) => void;
  onDuplicate: (route: TravelRouteOption) => void;
  onCopyText: (route: TravelRouteOption) => void;
  onRemove: (id: string) => void;
}

const RouteCard: React.FC<RouteCardProps> = React.memo(
  ({
    route,
    altNumber,
    direction,
    onUpdateField,
    onSetPrimary,
    onDuplicate,
    onCopyText,
    onRemove,
  }) => {
    const checkpoints = route.checkpoints || [];
    const chainPreview = formatRouteChain(route);
    const dirNoun = direction === 'departure' ? 'Berangkat' : 'Pulang';

    const handleCheckpointChange = (idx: number, val: string) => {
      const next = [...checkpoints];
      next[idx] = val;
      onUpdateField(route.id, 'checkpoints', next);
    };

    const handleAddCheckpoint = () => {
      onUpdateField(route.id, 'checkpoints', [...checkpoints, '']);
    };

    const handleMoveCheckpoint = (idx: number, delta: -1 | 1) => {
      const target = idx + delta;
      if (target < 0 || target >= checkpoints.length) return;
      const next = [...checkpoints];
      const [moved] = next.splice(idx, 1);
      next.splice(target, 0, moved);
      onUpdateField(route.id, 'checkpoints', next);
    };

    const handleRemoveCheckpoint = (idx: number) => {
      onUpdateField(
        route.id,
        'checkpoints',
        checkpoints.filter((_, i) => i !== idx)
      );
    };

    return (
      <article
        className={`rounded-2xl border p-4 sm:p-5 space-y-4 transition-colors ${
          route.isPrimary
            ? 'bg-[#FFF9EC] dark:bg-[#2F0912] border-amber-400 dark:border-amber-500/60'
            : 'bg-[#FDF7EC] dark:bg-[#1D050B] border-amber-200/80 dark:border-[#521623]'
        }`}
      >
        {/* Route Card Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-amber-200/75 dark:border-[#521623]">
          <div className="flex items-center gap-2 min-w-0">
            {route.isPrimary ? (
              <CheckCircle2
                className="w-4 h-4 text-[#7A1326] dark:text-amber-400 shrink-0"
                aria-hidden="true"
              />
            ) : (
              <Route
                className="w-4 h-4 text-stone-500 dark:text-amber-200/70 shrink-0"
                aria-hidden="true"
              />
            )}
            <span
              className={`text-xs sm:text-sm font-bold ${
                route.isPrimary
                  ? 'text-[#7A1326] dark:text-amber-300'
                  : 'text-stone-700 dark:text-amber-100/85'
              }`}
            >
              {route.isPrimary
                ? `Rute Utama ${dirNoun}`
                : `Alternatif ${dirNoun} ${altNumber ?? ''}`}
            </span>
            {(route.distanceKm.trim() || route.durationText.trim()) && (
              <span className="hidden sm:inline text-xs text-stone-500 dark:text-amber-200/65 tabular-nums">
                · {[route.distanceKm.trim(), route.durationText.trim()].filter(Boolean).join(' · ')}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {!route.isPrimary && (
              <button
                type="button"
                onClick={() => onSetPrimary(route.id)}
                className="min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#7A1326] hover:bg-[#8E182E] dark:bg-amber-500 dark:hover:bg-amber-400 text-amber-50 dark:text-[#28060D] transition-colors cursor-pointer whitespace-nowrap"
              >
                Jadikan Utama
              </button>
            )}
            <button
              type="button"
              onClick={() => onCopyText(route)}
              title="Salin detail rute ke clipboard"
              className="min-h-[36px] px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-[#290810] border border-amber-200 dark:border-[#631D2D] text-[#6E1223] dark:text-amber-200 hover:bg-[#F7EEDB] dark:hover:bg-[#3A0A15] inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Copy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Salin</span>
            </button>
            <button
              type="button"
              onClick={() => onDuplicate(route)}
              title="Duplikat menjadi opsi alternatif baru"
              className="min-h-[36px] px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-[#290810] border border-amber-200 dark:border-[#631D2D] text-[#6E1223] dark:text-amber-200 hover:bg-[#F7EEDB] dark:hover:bg-[#3A0A15] inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
            >
              <CopyPlus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Buat Alternatif</span>
              <span className="sm:hidden">Duplikat</span>
            </button>
            <button
              type="button"
              onClick={() => onRemove(route.id)}
              aria-label={`Hapus ${route.name || 'rute'}`}
              className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-stone-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors cursor-pointer"
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Route Title & Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-6">
            <label className="block text-xs font-semibold text-stone-700 dark:text-amber-100/90 mb-1">
              Nama Jalur / Rute
            </label>
            <input
              type="text"
              value={route.name}
              onChange={(e) => onUpdateField(route.id, 'name', e.target.value)}
              placeholder={
                direction === 'departure'
                  ? 'Misal: Jalur Tol Cipularang - Pasteur'
                  : 'Misal: Jalur Tol Soroja - Cipularang - Jakarta'
              }
              className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-amber-200 dark:border-[#631D2D] bg-white dark:bg-[#140307] text-sm font-semibold text-stone-900 dark:text-amber-50 placeholder:font-normal placeholder:text-stone-400 dark:placeholder:text-amber-200/40 focus:outline-none focus:ring-2 focus:ring-[#7A1326]/25 dark:focus:ring-amber-400/25 focus:border-[#7A1326] dark:focus:border-amber-400"
            />
          </div>

          <div className="md:col-span-3">
            <label className="block text-xs font-semibold text-stone-700 dark:text-amber-100/90 mb-1">
              Estimasi Jarak
            </label>
            <div className="relative flex items-center">
              <Navigation
                className="w-3.5 h-3.5 text-[#7A1326] dark:text-amber-400 absolute left-3 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                value={route.distanceKm}
                onChange={(e) => onUpdateField(route.id, 'distanceKm', e.target.value)}
                placeholder="168 km"
                className="w-full min-h-[42px] pl-8 pr-3 py-2 rounded-xl border border-amber-200 dark:border-[#631D2D] bg-white dark:bg-[#140307] text-sm font-semibold text-stone-900 dark:text-amber-50 tabular-nums placeholder:font-normal placeholder:text-stone-400 dark:placeholder:text-amber-200/40 focus:outline-none focus:ring-2 focus:ring-[#7A1326]/25 dark:focus:ring-amber-400/25 focus:border-[#7A1326] dark:focus:border-amber-400"
              />
            </div>
          </div>

          <div className="md:col-span-3">
            <label className="block text-xs font-semibold text-stone-700 dark:text-amber-100/90 mb-1">
              Estimasi Tempuh
            </label>
            <div className="relative flex items-center">
              <Clock
                className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 absolute left-3 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                value={route.durationText}
                onChange={(e) => onUpdateField(route.id, 'durationText', e.target.value)}
                placeholder="3 jam 30 menit"
                className="w-full min-h-[42px] pl-8 pr-3 py-2 rounded-xl border border-amber-200 dark:border-[#631D2D] bg-white dark:bg-[#140307] text-sm font-semibold text-stone-900 dark:text-amber-50 tabular-nums placeholder:font-normal placeholder:text-stone-400 dark:placeholder:text-amber-200/40 focus:outline-none focus:ring-2 focus:ring-[#7A1326]/25 dark:focus:ring-amber-400/25 focus:border-[#7A1326] dark:focus:border-amber-400"
              />
            </div>
          </div>
        </div>

        {/* Origin & Destination */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-stone-700 dark:text-amber-100/90 mb-1">
              {direction === 'departure' ? 'Titik Keberangkatan' : 'Titik Mulai Pulang'}
            </label>
            <div className="relative flex items-center">
              <MapPin
                className="w-4 h-4 text-[#7A1326] dark:text-amber-400 absolute left-3 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                value={route.origin}
                onChange={(e) => onUpdateField(route.id, 'origin', e.target.value)}
                placeholder={
                  direction === 'departure'
                    ? 'Misal: Kantor Pusat Jakarta'
                    : 'Misal: Hotel / Wisata Terakhir Bandung'
                }
                className="w-full min-h-[42px] pl-9 pr-3 py-2 rounded-xl border border-amber-200 dark:border-[#631D2D] bg-white dark:bg-[#140307] text-sm font-medium text-stone-900 dark:text-amber-50 placeholder:text-stone-400 dark:placeholder:text-amber-200/40 focus:outline-none focus:ring-2 focus:ring-[#7A1326]/25 dark:focus:ring-amber-400/25 focus:border-[#7A1326] dark:focus:border-amber-400"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 dark:text-amber-100/90 mb-1">
              {direction === 'departure' ? 'Tujuan Wisata' : 'Titik Kepulangan (Kota Asal)'}
            </label>
            <div className="relative flex items-center">
              <Flag
                className="w-4 h-4 text-amber-600 dark:text-amber-400 absolute left-3 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                value={route.destination}
                onChange={(e) => onUpdateField(route.id, 'destination', e.target.value)}
                placeholder={
                  direction === 'departure'
                    ? 'Misal: Lembang & Ciwidey, Bandung'
                    : 'Misal: Kantor Pusat Jakarta'
                }
                className="w-full min-h-[42px] pl-9 pr-3 py-2 rounded-xl border border-amber-200 dark:border-[#631D2D] bg-white dark:bg-[#140307] text-sm font-medium text-stone-900 dark:text-amber-50 placeholder:text-stone-400 dark:placeholder:text-amber-200/40 focus:outline-none focus:ring-2 focus:ring-[#7A1326]/25 dark:focus:ring-amber-400/25 focus:border-[#7A1326] dark:focus:border-amber-400"
              />
            </div>
          </div>
        </div>

        {/* Checkpoints / Persinggahan */}
        <div className="space-y-2.5 pt-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-stone-700 dark:text-amber-100/90">
              Jalur yang Dilalui & Titik Singgah ({checkpoints.length} pos)
            </span>
            <button
              type="button"
              onClick={handleAddCheckpoint}
              className="min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-semibold bg-white dark:bg-[#290810] border border-amber-200 dark:border-[#631D2D] text-[#6E1223] dark:text-amber-200 hover:bg-[#F7EEDB] dark:hover:bg-[#3A0A15] inline-flex items-center gap-1 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Tambah Pos / Jalur</span>
            </button>
          </div>

          {checkpoints.length > 0 && (
            <div className="space-y-2">
              {checkpoints.map((cp, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <span className="w-6 text-center text-xs font-bold text-[#7A1326] dark:text-amber-300 tabular-nums shrink-0">
                    {idx + 1}.
                  </span>
                  <input
                    type="text"
                    value={cp}
                    onChange={(e) => handleCheckpointChange(idx, e.target.value)}
                    placeholder={`Pos singgah / ruas jalan ke-${idx + 1} (misal: Rest Area KM 57)`}
                    aria-label={`Titik singgah ke-${idx + 1}`}
                    className="flex-1 min-w-0 min-h-[40px] px-3 py-1.5 rounded-lg border border-amber-200 dark:border-[#631D2D] bg-white dark:bg-[#140307] text-xs sm:text-sm text-stone-800 dark:text-amber-50 placeholder:text-stone-400 dark:placeholder:text-amber-200/40 focus:outline-none focus:ring-2 focus:ring-[#7A1326]/25 dark:focus:ring-amber-400/25 focus:border-[#7A1326] dark:focus:border-amber-400"
                  />
                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => handleMoveCheckpoint(idx, -1)}
                      aria-label="Geser titik singgah ke atas"
                      className="min-h-[38px] min-w-[36px] flex items-center justify-center rounded-lg text-stone-500 dark:text-amber-200/70 disabled:opacity-30 hover:bg-amber-100/70 dark:hover:bg-[#3A0B16] cursor-pointer disabled:cursor-default"
                    >
                      <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === checkpoints.length - 1}
                      onClick={() => handleMoveCheckpoint(idx, 1)}
                      aria-label="Geser titik singgah ke bawah"
                      className="min-h-[38px] min-w-[36px] flex items-center justify-center rounded-lg text-stone-500 dark:text-amber-200/70 disabled:opacity-30 hover:bg-amber-100/70 dark:hover:bg-[#3A0B16] cursor-pointer disabled:cursor-default"
                    >
                      <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveCheckpoint(idx)}
                      aria-label="Hapus titik singgah"
                      className="min-h-[38px] min-w-[36px] flex items-center justify-center rounded-lg text-stone-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Connected Path Preview */}
          {chainPreview && (
            <div className="px-3.5 py-2.5 rounded-xl bg-white/85 dark:bg-[#140307] border border-amber-200/70 dark:border-[#521623] text-xs text-stone-700 dark:text-amber-100/85 leading-relaxed">
              <span className="font-semibold text-[#7A1326] dark:text-amber-300 mr-1.5">
                Alur Jalur:
              </span>
              <span>{chainPreview}</span>
            </div>
          )}
        </div>

        {/* Road Condition & Notes */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <div>
            <label className="block text-xs font-semibold text-stone-700 dark:text-amber-100/90 mb-1">
              Kondisi Jalan & Akses Kendaraan
            </label>
            <input
              type="text"
              value={route.roadCondition}
              onChange={(e) => onUpdateField(route.id, 'roadCondition', e.target.value)}
              placeholder="Misal: Tol lancar / Aman untuk Big Bus"
              className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-amber-200 dark:border-[#631D2D] bg-white dark:bg-[#140307] text-xs sm:text-sm text-stone-800 dark:text-amber-50 placeholder:text-stone-400 dark:placeholder:text-amber-200/40 focus:outline-none focus:ring-2 focus:ring-[#7A1326]/25 dark:focus:ring-amber-400/25 focus:border-[#7A1326] dark:focus:border-amber-400"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 dark:text-amber-100/90 mb-1">
              Catatan / Kapan Rute Dipilih
            </label>
            <input
              type="text"
              value={route.notes}
              onChange={(e) => onUpdateField(route.id, 'notes', e.target.value)}
              placeholder="Misal: Dipakai jika jalur tol utama macet"
              className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-amber-200 dark:border-[#631D2D] bg-white dark:bg-[#140307] text-xs sm:text-sm text-stone-800 dark:text-amber-50 placeholder:text-stone-400 dark:placeholder:text-amber-200/40 focus:outline-none focus:ring-2 focus:ring-[#7A1326]/25 dark:focus:ring-amber-400/25 focus:border-[#7A1326] dark:focus:border-amber-400"
            />
          </div>
        </div>
      </article>
    );
  }
);

RouteCard.displayName = 'RouteCard';

export const RoutePlanner: React.FC<RoutePlannerProps> = React.memo(
  ({ tripDestination, routes, onUpdateRoutes, onShowToast }) => {
    const [activeDirection, setActiveDirection] = useState<RouteDirection>('departure');

    const departureRoutes = routes.filter((r) => getRouteDirection(r) === 'departure');
    const returnRoutes = routes.filter((r) => getRouteDirection(r) === 'return');

    const currentRoutes =
      activeDirection === 'departure' ? departureRoutes : returnRoutes;
    const primaryRoute = currentRoutes.find((r) => r.isPrimary) ?? currentRoutes[0];
    const alternativeRoutes = currentRoutes.filter((r) => r.id !== primaryRoute?.id);

    const primaryDeparture =
      departureRoutes.find((r) => r.isPrimary) ?? departureRoutes[0];

    const handleAddRoute = (preset?: (typeof ROUTE_PRESETS)[number]) => {
      const hasPrimaryInDir = currentRoutes.some((r) => r.isPrimary);
      const nextAltNum = currentRoutes.filter((r) => !r.isPrimary).length + 1;
      const dirLabel = activeDirection === 'departure' ? 'Berangkat' : 'Pulang';

      const defaultOrigin =
        activeDirection === 'departure'
          ? primaryRoute?.origin || ''
          : primaryRoute?.origin || primaryDeparture?.destination || tripDestination || '';

      const defaultDest =
        activeDirection === 'departure'
          ? primaryRoute?.destination || tripDestination || ''
          : primaryRoute?.destination || primaryDeparture?.origin || '';

      const newRoute: TravelRouteOption = {
        id: uid(),
        direction: activeDirection,
        name: preset
          ? hasPrimaryInDir
            ? `${preset.namePrefix} (${dirLabel})`
            : `${preset.namePrefix.replace(/^Alternatif\s+/i, '')} (${dirLabel})`
          : hasPrimaryInDir
            ? `Alternatif ${dirLabel} ${nextAltNum}`
            : `Rute Utama ${dirLabel}`,
        isPrimary: !hasPrimaryInDir,
        origin: defaultOrigin,
        destination: defaultDest,
        checkpoints: [''],
        distanceKm: '',
        durationText: '',
        roadCondition: preset?.roadCondition || '',
        notes: preset?.notes || '',
      };

      onUpdateRoutes([...routes, newRoute]);
      onShowToast(
        newRoute.isPrimary
          ? `Rute utama ${dirLabel.toLowerCase()} ditambahkan.`
          : `Rute alternatif ${dirLabel.toLowerCase()} ditambahkan.`
      );
    };

    const handleCreateReversedReturnFromDeparture = () => {
      if (!primaryDeparture) {
        onShowToast('Belum ada rute keberangkatan untuk dibalik arahnya.');
        return;
      }
      const hasPrimaryReturn = returnRoutes.some((r) => r.isPrimary);
      const reversedCheckpoints = [...(primaryDeparture.checkpoints || [])]
        .map((c) => c.trim())
        .filter(Boolean)
        .reverse();

      const newReturn: TravelRouteOption = {
        id: uid(),
        direction: 'return',
        name: primaryDeparture.name
          ? `${primaryDeparture.name} (Arah Pulang)`
          : 'Rute Pulang (Kebalikan Berangkat)',
        isPrimary: !hasPrimaryReturn,
        origin: primaryDeparture.destination || tripDestination || '',
        destination: primaryDeparture.origin || '',
        checkpoints: reversedCheckpoints.length > 0 ? reversedCheckpoints : [''],
        distanceKm: primaryDeparture.distanceKm,
        durationText: primaryDeparture.durationText,
        roadCondition: primaryDeparture.roadCondition,
        notes: 'Disusun dari kebalikan rute keberangkatan utama.',
      };

      onUpdateRoutes([...routes, newReturn]);
      onShowToast('Rute kembali berhasil dibuat dari kebalikan rute keberangkatan.');
    };

    const handleUpdateField = <K extends keyof TravelRouteOption>(
      id: string,
      field: K,
      value: TravelRouteOption[K]
    ) => {
      onUpdateRoutes(
        routes.map((r) => (r.id === id ? { ...r, [field]: value } : r))
      );
    };

    const handleSetPrimary = (id: string) => {
      const target = routes.find((r) => r.id === id);
      if (!target) return;
      const targetDir = getRouteDirection(target);

      onUpdateRoutes(
        routes.map((r) =>
          getRouteDirection(r) === targetDir
            ? { ...r, isPrimary: r.id === id }
            : r
        )
      );
      onShowToast(
        `"${target.name || 'Rute terpilih'}" dijadikan Rute Utama ${
          targetDir === 'departure' ? 'Keberangkatan' : 'Pulang'
        }.`
      );
    };

    const handleDuplicateAsAlternative = (source: TravelRouteOption) => {
      const sourceDir = getRouteDirection(source);
      const altCount =
        routes.filter(
          (r) => getRouteDirection(r) === sourceDir && !r.isPrimary
        ).length + 1;
      const copy: TravelRouteOption = {
        ...source,
        id: uid(),
        direction: sourceDir,
        name: `${
          source.name
            ? `${source.name} (Alternatif ${altCount})`
            : `Rute Alternatif ${altCount}`
        }`,
        isPrimary: false,
        checkpoints: [...(source.checkpoints || [])],
      };
      onUpdateRoutes([...routes, copy]);
      onShowToast('Salinan rute alternatif berhasil dibuat.');
    };

    const handleCopyRouteText = async (route: TravelRouteOption) => {
      const dir = getRouteDirection(route);
      const dirText = dir === 'departure' ? 'KEBERANGKATAN' : 'KEMBALI / PULANG';
      const label = route.isPrimary
        ? `RUTE UTAMA ${dirText}`
        : `ALTERNATIF ${dirText}`;
      const chain = formatRouteChain(route);
      const lines = [
        `*${label}: ${route.name || '-'}*`,
        ...(chain ? [`Jalur: ${chain}`] : []),
        ...(route.distanceKm || route.durationText
          ? [
              `Estimasi: ${[route.distanceKm, route.durationText]
                .filter(Boolean)
                .join(' · ')}`,
            ]
          : []),
        ...(route.roadCondition ? [`Kondisi Jalan: ${route.roadCondition}`] : []),
        ...(route.notes ? [`Catatan: ${route.notes}`] : []),
      ].join('\n');

      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(lines);
          onShowToast('Detail rute disalin ke clipboard.');
          return;
        }
      } catch {
        // fallback below
      }

      const textarea = document.createElement('textarea');
      textarea.value = lines;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
        onShowToast('Detail rute disalin ke clipboard.');
      } catch {
        onShowToast('Gagal menyalin rute.');
      }
      document.body.removeChild(textarea);
    };

    const handleRemoveRoute = (id: string) => {
      const target = routes.find((r) => r.id === id);
      const targetDir = target ? getRouteDirection(target) : activeDirection;
      const remaining = routes.filter((r) => r.id !== id);

      const dirStillHasPrimary = remaining.some(
        (r) => getRouteDirection(r) === targetDir && r.isPrimary
      );
      if (!dirStillHasPrimary) {
        const firstIdxInDir = remaining.findIndex(
          (r) => getRouteDirection(r) === targetDir
        );
        if (firstIdxInDir !== -1) {
          remaining[firstIdxInDir] = {
            ...remaining[firstIdxInDir],
            isPrimary: true,
          };
        }
      }
      onUpdateRoutes(remaining);
      onShowToast('Rute dihapus.');
    };

    const orderedRoutes = primaryRoute
      ? [primaryRoute, ...alternativeRoutes]
      : currentRoutes;

    let altCounter = 0;

    return (
      <div className="space-y-5">
        {/* Direction Selector (Keberangkatan vs Kembali / Pulang) */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Arah rute perjalanan"
            className="inline-flex max-w-full overflow-x-auto p-1 rounded-xl bg-[#F7EEDB] dark:bg-[#190409] border border-amber-200/80 dark:border-[#521623] gap-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeDirection === 'departure'}
              onClick={() => setActiveDirection('departure')}
              className={`min-h-[42px] px-3.5 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                activeDirection === 'departure'
                  ? 'bg-[#7A1326] dark:bg-amber-500 text-amber-50 dark:text-[#28060D] shadow-xs'
                  : 'text-stone-700 dark:text-amber-100/75 hover:text-[#7A1326] dark:hover:text-amber-200'
              }`}
            >
              <Navigation className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Rute Keberangkatan ({departureRoutes.length})</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeDirection === 'return'}
              onClick={() => setActiveDirection('return')}
              className={`min-h-[42px] px-3.5 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                activeDirection === 'return'
                  ? 'bg-[#7A1326] dark:bg-amber-500 text-amber-50 dark:text-[#28060D] shadow-xs'
                  : 'text-stone-700 dark:text-amber-100/75 hover:text-[#7A1326] dark:hover:text-amber-200'
              }`}
            >
              <Undo2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Rute Kembali / Pulang ({returnRoutes.length})</span>
            </button>
          </div>

          {activeDirection === 'return' && primaryDeparture && (
            <button
              type="button"
              onClick={handleCreateReversedReturnFromDeparture}
              className="min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#F7EEDB] dark:bg-[#3A0A15] hover:bg-[#EFE1C4] dark:hover:bg-[#4B0E1C] text-[#6E1223] dark:text-amber-200 border border-amber-200/80 dark:border-[#631D2D] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <ArrowLeftRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Salin Kebalikan Rute Berangkat</span>
            </button>
          )}
        </div>

        {/* Overview Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-0.5">
            <h3 className="text-sm sm:text-base font-bold text-[#5C0E1D] dark:text-amber-50">
              {activeDirection === 'departure'
                ? 'Rute Keberangkatan Utama & Jalur Alternatif'
                : 'Rute Kembali / Pulang Utama & Jalur Alternatif'}
            </h3>
            <p className="text-xs sm:text-sm text-stone-600 dark:text-amber-100/75">
              {activeDirection === 'departure'
                ? 'Atur jalur utama rombongan menuju lokasi wisata beserta beberapa alternatif jika terjadi kemacetan.'
                : 'Atur jalur utama kepulangan menuju titik asal beserta alternatif cadangan untuk arus balik sore/malam.'}
            </p>
          </div>

          {currentRoutes.length > 0 && (
            <span className="text-xs font-semibold text-[#7A1326] dark:text-amber-300 tabular-nums whitespace-nowrap">
              {primaryRoute ? '1 Rute Utama' : '0 Utama'} · {alternativeRoutes.length} Alternatif
            </span>
          )}
        </div>

        {/* Comparison Quick Table when >= 2 routes exist in active direction */}
        {orderedRoutes.length >= 2 && (
          <div className="rounded-xl border border-amber-200/80 dark:border-[#521623] bg-[#FDF7EC] dark:bg-[#190409] overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-b border-amber-200/80 dark:border-[#521623] text-stone-600 dark:text-amber-200/75 text-left">
                  <th className="px-3.5 py-2 font-semibold">Status</th>
                  <th className="px-3.5 py-2 font-semibold">Nama Rute</th>
                  <th className="px-3.5 py-2 font-semibold text-right whitespace-nowrap">
                    Jarak
                  </th>
                  <th className="px-3.5 py-2 font-semibold text-right whitespace-nowrap">
                    Waktu
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-amber-200/60 dark:divide-[#521623]/70">
                {orderedRoutes.map((r, i) => (
                  <tr key={r.id}>
                    <td className="px-3.5 py-2 whitespace-nowrap font-semibold text-[#7A1326] dark:text-amber-300">
                      {r.isPrimary ? 'Utama' : `Alternatif ${i}`}
                    </td>
                    <td className="px-3.5 py-2 font-medium text-stone-800 dark:text-amber-50">
                      {r.name || 'Belum diberi nama'}
                    </td>
                    <td className="px-3.5 py-2 text-right tabular-nums text-stone-700 dark:text-amber-100/80 whitespace-nowrap">
                      {r.distanceKm || '-'}
                    </td>
                    <td className="px-3.5 py-2 text-right tabular-nums text-stone-700 dark:text-amber-100/80 whitespace-nowrap">
                      {r.durationText || '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Route Cards or Empty State */}
        {orderedRoutes.length === 0 ? (
          <div className="py-8 px-4 rounded-2xl border border-dashed border-amber-300 dark:border-[#631D2D] text-center space-y-3">
            <p className="text-sm font-medium text-stone-600 dark:text-amber-100/80">
              {activeDirection === 'departure'
                ? 'Belum ada rute keberangkatan yang direncanakan.'
                : 'Belum ada rute kembali / pulang yang direncanakan.'}
            </p>
            <p className="text-xs text-stone-500 dark:text-amber-200/65 max-w-md mx-auto">
              {activeDirection === 'departure'
                ? 'Tambahkan rute keberangkatan utama terlebih dahulu, lalu lengkapi dengan beberapa jalur alternatif.'
                : 'Tambahkan rute pulang utama atau gunakan tombol Salin Kebalikan Rute Berangkat agar lebih cepat.'}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => handleAddRoute(ROUTE_PRESETS[0])}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-xl text-xs sm:text-sm font-semibold bg-[#7A1326] hover:bg-[#8E182E] dark:bg-amber-500 dark:hover:bg-amber-400 text-amber-50 dark:text-[#28060D] transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>
                  {activeDirection === 'departure'
                    ? 'Tambah Rute Berangkat'
                    : 'Tambah Rute Pulang'}
                </span>
              </button>
              {activeDirection === 'return' && primaryDeparture && (
                <button
                  type="button"
                  onClick={handleCreateReversedReturnFromDeparture}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-xl text-xs sm:text-sm font-semibold bg-[#F7EEDB] dark:bg-[#3A0A15] hover:bg-[#EFE1C4] dark:hover:bg-[#4B0E1C] text-[#6E1223] dark:text-amber-200 transition-colors cursor-pointer"
                >
                  <ArrowLeftRight className="w-4 h-4" aria-hidden="true" />
                  <span>Balik Arah Rute Berangkat</span>
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {orderedRoutes.map((route) => {
              const altNum = route.isPrimary ? null : ++altCounter;
              return (
                <RouteCard
                  key={route.id}
                  route={route}
                  altNumber={altNum}
                  direction={activeDirection}
                  onUpdateField={handleUpdateField}
                  onSetPrimary={handleSetPrimary}
                  onDuplicate={handleDuplicateAsAlternative}
                  onCopyText={handleCopyRouteText}
                  onRemove={handleRemoveRoute}
                />
              );
            })}
          </div>
        )}

        {/* Add Route & Preset Triggers */}
        <div className="pt-1 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleAddRoute()}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-xl text-xs sm:text-sm font-semibold bg-[#7A1326] hover:bg-[#8E182E] dark:bg-amber-500 dark:hover:bg-amber-400 text-amber-50 dark:text-[#28060D] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>
              {currentRoutes.length === 0
                ? activeDirection === 'departure'
                  ? 'Buat Rute Berangkat Utama'
                  : 'Buat Rute Pulang Utama'
                : activeDirection === 'departure'
                  ? 'Tambah Alternatif Berangkat'
                  : 'Tambah Alternatif Pulang'}
            </span>
          </button>

          {ROUTE_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => handleAddRoute(preset)}
              className="min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-medium bg-[#F7EEDB] dark:bg-[#3A0A15] text-[#6E1223] dark:text-amber-200 hover:bg-[#EFE1C4] dark:hover:bg-[#4B0E1C] inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>+ {preset.label}</span>
              <ArrowRight className="w-3 h-3 opacity-65" aria-hidden="true" />
            </button>
          ))}
        </div>
      </div>
    );
  }
);

RoutePlanner.displayName = 'RoutePlanner';
