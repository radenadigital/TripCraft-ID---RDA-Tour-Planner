import React from 'react';
import { BusinessProfile, CostCategory, TripCalculation, TripPlanState } from '../types/trip';
import {
  addDaysToIsoDate,
  calculateCombinedRosterStats,
  formatIndoDate,
  formatRouteChain,
  formatRupiah,
} from '../utils/tripUtils';

interface PrintReportProps {
  state: TripPlanState;
  calc: TripCalculation;
  businessProfile?: BusinessProfile;
  previewMode?: boolean;
}

const PRINT_CATEGORIES: { key: CostCategory; title: string }[] = [
  { key: 'transport', title: 'A. Transportasi & Perjalanan' },
  { key: 'accommodation', title: 'B. Penginapan & Akomodasi' },
  { key: 'tickets', title: 'C. Tiket Objek Wisata & Wahana' },
  { key: 'consumption', title: 'D. Konsumsi & Perlengkapan Rombongan' },
];

export const PrintReport: React.FC<PrintReportProps> = React.memo(
  ({ state, calc, businessProfile, previewMode = false }) => {
    const now = new Date();
    const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

    const orgName =
      businessProfile?.businessName?.trim() || 'TripCraft ID - RDA Tour Planner';
    const orgTagline = businessProfile?.tagline?.trim() || '';
    const orgContact = [
      businessProfile?.phone?.trim() || '',
      businessProfile?.email?.trim() || '',
      businessProfile?.website?.trim() || '',
    ]
      .filter(Boolean)
      .join(' · ');
    const orgAddress = businessProfile?.address?.trim() || '';

    let rowNum = 1;
    const hasAnyItems = PRINT_CATEGORIES.some(
      (cat) => (state.items[cat.key] || []).length > 0
    );

    const generalRosterList = state.generalRoster || [];
    const rosterList = state.roster || [];
    const pageCardClass = previewMode
      ? 'bg-white text-slate-900 p-5 sm:p-8 rounded-xl border border-stone-200 shadow-sm'
      : 'bg-white text-slate-900';

    return (
      <div
        className={
          previewMode
            ? 'max-w-4xl mx-auto space-y-6'
            : 'print-only hidden max-w-4xl mx-auto bg-white text-slate-900'
        }
      >
        {/* Halaman Utama: Proposal & RAB */}
        <div className={pageCardClass}>
          {/* Header Dokumen */}
          <div className="border-b-2 border-[#7A1326] pb-4 mb-5 flex items-start justify-between gap-4">
            <div className="flex items-start gap-3 min-w-0">
              {businessProfile?.logoDataUrl && (
                <img
                  src={businessProfile.logoDataUrl}
                  alt="Logo usaha"
                  className="w-12 h-12 object-contain shrink-0 rounded"
                />
              )}
              <div className="min-w-0">
                <p className="text-[11px] font-bold text-[#7A1326] mb-1">
                  Rencana Anggaran Biaya (RAB) & Proposal Paket Wisata
                </p>
                <h1 className="text-2xl font-extrabold text-slate-900">
                  {state.tripTitle.trim() || 'Rencana Perjalanan Wisata Rombongan'}
                </h1>
                <p className="text-sm font-medium text-slate-600 mt-0.5">
                  {state.tripDestination.trim() || 'Destinasi Wisata'}
                </p>
                {orgAddress && (
                  <p className="text-[11px] text-slate-500 mt-0.5">{orgAddress}</p>
                )}
              </div>
            </div>
            <div className="text-right shrink-0">
              <p className="text-sm font-extrabold text-[#7A1326]">{orgName}</p>
              {orgTagline && (
                <p className="text-[11px] text-slate-600">{orgTagline}</p>
              )}
              {orgContact && (
                <p className="text-[10px] text-slate-500">{orgContact}</p>
              )}
              <p className="text-[11px] text-slate-500 mt-0.5">
                Dicetak pada: {formatIndoDate(todayIso, 'full')}
              </p>
            </div>
          </div>

          {/* Info & Highlight Biaya */}
          <div className="grid grid-cols-3 gap-4 mb-6">
            <div className="col-span-2 p-3.5 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-2 gap-y-2.5 gap-x-4 text-xs">
              <div>
                <span className="text-slate-500 block">Tanggal Berangkat:</span>
                <strong className="text-slate-800 text-xs sm:text-sm">
                  {formatIndoDate(state.tripDate, 'full')}
                  {state.departureTime?.trim()
                    ? ` · ${state.departureTime.trim()}`
                    : ''}
                </strong>
              </div>
              <div>
                <span className="text-slate-500 block">Tanggal Kepulangan:</span>
                <strong className="text-slate-800 text-xs sm:text-sm">
                  {formatIndoDate(state.tripEndDate, 'full')}
                  {state.returnTime?.trim()
                    ? ` · Est. ${state.returnTime.trim()}`
                    : ''}
                </strong>
              </div>
              <div>
                <span className="text-slate-500 block">Durasi Perjalanan:</span>
                <strong className="text-slate-800 text-xs sm:text-sm">
                  {state.tripDays} Hari {state.tripNights} Malam
                </strong>
              </div>
              <div>
                <span className="text-slate-500 block">
                  Rombongan (Peserta + Panitia):
                </span>
                <strong className="text-slate-800 text-xs sm:text-sm">
                  {calc.payingPax} Peserta + {calc.freePax} Panitia
                </strong>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 flex flex-col justify-center text-right">
              <span className="text-[11px] font-bold text-[#7A1326]">
                Estimasi Biaya per Peserta
              </span>
              <span className="text-2xl font-extrabold text-[#4A0B17] mt-1 tabular-nums">
                {formatRupiah(calc.finalPerPax)}
              </span>
              <span className="text-[11px] text-slate-600 mt-0.5 tabular-nums">
                Total rombongan: {calc.totalAllPax} orang
              </span>
            </div>
          </div>

          {/* Tabel Rincian */}
          <div className="mb-6">
            <h2 className="text-sm font-bold text-slate-700 mb-2">
              Rincian Kebutuhan & Biaya Operasional
            </h2>
            <table className="w-full border-collapse border border-slate-300 text-xs">
              <thead>
                <tr className="bg-slate-100 text-slate-700">
                  <th className="border border-slate-300 px-2.5 py-2 text-left w-8">
                    No
                  </th>
                  <th className="border border-slate-300 px-2.5 py-2 text-left">
                    Kategori & Uraian Kebutuhan
                  </th>
                  <th className="border border-slate-300 px-2.5 py-2 text-center w-20">
                    Jumlah
                  </th>
                  <th className="border border-slate-300 px-2.5 py-2 text-center w-24">
                    Durasi/Kali
                  </th>
                  <th className="border border-slate-300 px-2.5 py-2 text-right w-28">
                    Harga Satuan
                  </th>
                  <th className="border border-slate-300 px-2.5 py-2 text-right w-32">
                    Subtotal
                  </th>
                </tr>
              </thead>
              <tbody>
                {!hasAnyItems ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="border border-slate-300 px-3 py-4 text-center text-slate-500"
                    >
                      Belum ada rincian item biaya yang dimasukkan.
                    </td>
                  </tr>
                ) : (
                  PRINT_CATEGORIES.map((cat) => {
                    const list = state.items[cat.key] || [];
                    if (list.length === 0) return null;
                    return (
                      <React.Fragment key={cat.key}>
                        <tr className="bg-slate-50 font-bold text-slate-800">
                          <td
                            colSpan={6}
                            className="border border-slate-300 px-2.5 py-1.5"
                          >
                            {cat.title}
                          </td>
                        </tr>
                        {list.map((item) => {
                          const sub =
                            (Number(item.qty) || 0) *
                            (Number(item.price) || 0) *
                            (Number(item.mult) || 1);
                          return (
                            <tr key={item.id}>
                              <td className="border border-slate-300 px-2.5 py-1.5 text-center tabular-nums">
                                {rowNum++}
                              </td>
                              <td className="border border-slate-300 px-2.5 py-1.5">
                                {item.name}
                              </td>
                              <td className="border border-slate-300 px-2.5 py-1.5 text-center tabular-nums">
                                {item.qty}
                              </td>
                              <td className="border border-slate-300 px-2.5 py-1.5 text-center tabular-nums">
                                {item.mult} {item.multLabel}
                              </td>
                              <td className="border border-slate-300 px-2.5 py-1.5 text-right tabular-nums">
                                {formatRupiah(item.price)}
                              </td>
                              <td className="border border-slate-300 px-2.5 py-1.5 text-right font-semibold tabular-nums">
                                {formatRupiah(sub)}
                              </td>
                            </tr>
                          );
                        })}
                      </React.Fragment>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Rencana Rute Perjalanan & Alternatif */}
          {(state.routes || []).length > 0 && (() => {
            const routesList = state.routes || [];
            const depRoutes = routesList.filter(
              (r) => (r.direction ?? 'departure') === 'departure'
            );
            const retRoutes = routesList.filter((r) => r.direction === 'return');
            const groups = [
              { title: 'A. Rute Keberangkatan', list: depRoutes },
              { title: 'B. Rute Kembali / Pulang', list: retRoutes },
            ].filter((g) => g.list.length > 0);

            return (
              <div className="mb-6">
                <h2 className="text-sm font-bold text-slate-700 mb-2">
                  Rencana Rute Keberangkatan, Kepulangan & Jalur Alternatif
                </h2>
                <table className="w-full border-collapse border border-slate-300 text-xs">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700">
                      <th className="border border-slate-300 px-2.5 py-2 text-left w-28">
                        Status Rute
                      </th>
                      <th className="border border-slate-300 px-2.5 py-2 text-left">
                        Nama Rute & Alur Jalur
                      </th>
                      <th className="border border-slate-300 px-2.5 py-2 text-center w-28">
                        Jarak / Waktu
                      </th>
                      <th className="border border-slate-300 px-2.5 py-2 text-left w-56">
                        Kondisi & Catatan
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {groups.map((grp) => {
                      const ordered = [
                        ...grp.list.filter((r) => r.isPrimary),
                        ...grp.list.filter((r) => !r.isPrimary),
                      ];
                      let altIdx = 0;
                      return (
                        <React.Fragment key={grp.title}>
                          <tr className="bg-slate-50 font-bold text-slate-800">
                            <td
                              colSpan={4}
                              className="border border-slate-300 px-2.5 py-1.5"
                            >
                              {grp.title}
                            </td>
                          </tr>
                          {ordered.map((route) => {
                            const statusLabel = route.isPrimary
                              ? 'Rute Utama'
                              : `Alternatif ${++altIdx}`;
                            const chain = formatRouteChain(route);
                            return (
                              <tr
                                key={route.id}
                                className={route.isPrimary ? 'bg-amber-50/40' : ''}
                              >
                                <td className="border border-slate-300 px-2.5 py-1.5 font-bold text-[#7A1326] align-top">
                                  {statusLabel}
                                </td>
                                <td className="border border-slate-300 px-2.5 py-1.5 align-top">
                                  <div className="font-bold text-slate-800">
                                    {route.name || '-'}
                                  </div>
                                  {chain && (
                                    <div className="text-slate-600 mt-0.5">
                                      {chain}
                                    </div>
                                  )}
                                </td>
                                <td className="border border-slate-300 px-2.5 py-1.5 text-center tabular-nums align-top">
                                  <div>{route.distanceKm || '-'}</div>
                                  <div className="text-slate-600">
                                    {route.durationText || ''}
                                  </div>
                                </td>
                                <td className="border border-slate-300 px-2.5 py-1.5 text-slate-600 align-top">
                                  {[route.roadCondition, route.notes]
                                    .filter((x) => x && x.trim())
                                    .join(' — ') || '-'}
                                </td>
                              </tr>
                            );
                          })}
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            );
          })()}

          {/* Rencana Perjalanan (Itinerary Harian) */}
          {(() => {
            const totalDays = Math.max(1, state.tripDays || 1);
            const daysWithItems = Array.from({ length: totalDays }, (_, i) => i + 1).filter(
              (d) => (state.itinerary?.[d] || []).length > 0
            );
            if (daysWithItems.length === 0) return null;
            return (
              <div className="mb-6">
                <h2 className="text-sm font-bold text-slate-700 mb-2">
                  Rencana Perjalanan Harian (Itinerary)
                </h2>
                <table className="w-full border-collapse border border-slate-300 text-xs">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700">
                      <th className="border border-slate-300 px-2.5 py-2 text-left w-20">
                        Waktu
                      </th>
                      <th className="border border-slate-300 px-2.5 py-2 text-left">
                        Destinasi / Kegiatan
                      </th>
                      <th className="border border-slate-300 px-2.5 py-2 text-left w-56">
                        Catatan
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {daysWithItems.map((dayNum) => {
                      const list = state.itinerary[dayNum] || [];
                      const dayDateLabel = state.tripDate
                        ? formatIndoDate(addDaysToIsoDate(state.tripDate, dayNum - 1), 'full')
                        : null;
                      return (
                        <React.Fragment key={dayNum}>
                          <tr className="bg-slate-50 font-bold text-slate-800">
                            <td
                              colSpan={3}
                              className="border border-slate-300 px-2.5 py-1.5"
                            >
                              Hari {dayNum}
                              {dayDateLabel ? ` · ${dayDateLabel}` : ''}
                            </td>
                          </tr>
                          {list.map((act) => (
                            <tr key={act.id}>
                              <td className="border border-slate-300 px-2.5 py-1.5 font-semibold tabular-nums">
                                {act.time || '-'}
                              </td>
                              <td className="border border-slate-300 px-2.5 py-1.5 font-medium">
                                {act.place || '-'}
                              </td>
                              <td className="border border-slate-300 px-2.5 py-1.5 text-slate-600">
                                {act.note || '-'}
                              </td>
                            </tr>
                          ))}
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            );
          })()}

          {/* Rekapitulasi & Tanda Tangan */}
          <div className="grid grid-cols-12 gap-6 items-start">
            <div className="col-span-7 space-y-3">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-2">
                <div>
                  <h3 className="font-bold text-slate-800 mb-1">
                    Catatan & Ketentuan Paket:
                  </h3>
                  <p className="text-slate-600 leading-relaxed whitespace-pre-line">
                    {state.tripNotes.trim() ||
                      'Harga sewaktu-waktu dapat menyesuaikan apabila terjadi perubahan jumlah peserta atau tarif resmi objek wisata.'}
                  </p>
                </div>

                {(businessProfile?.bankName?.trim() ||
                  businessProfile?.bankAccountNumber?.trim()) && (
                  <div className="pt-2 border-t border-slate-200">
                    <p className="font-bold text-[#7A1326]">
                      Rekening Pembayaran:
                    </p>
                    <p className="font-semibold text-slate-800">
                      {[
                        businessProfile?.bankName?.trim(),
                        businessProfile?.bankAccountNumber?.trim(),
                      ]
                        .filter(Boolean)
                        .join(' — ')}
                      {businessProfile?.bankAccountHolder?.trim()
                        ? ` (a.n. ${businessProfile.bankAccountHolder.trim()})`
                        : ''}
                    </p>
                  </div>
                )}

                {businessProfile?.footerNote?.trim() && (
                  <p className="pt-1.5 border-t border-slate-200 text-slate-600">
                    {businessProfile.footerNote.trim()}
                  </p>
                )}
              </div>

              <div className="pt-6 grid grid-cols-2 gap-4 text-center text-xs text-slate-600">
                <div>
                  <p className={businessProfile?.picName?.trim() ? 'mb-9' : 'mb-12'}>
                    Disusun Oleh,
                  </p>
                  {businessProfile?.picName?.trim() && (
                    <p className="font-bold text-slate-900 mb-0.5">
                      {businessProfile.picName.trim()}
                    </p>
                  )}
                  <p className="font-bold text-slate-800 border-t border-slate-400 pt-1 mx-4">
                    {businessProfile?.picRole?.trim() || 'Ketua Panitia / Tour Planner'}
                  </p>
                </div>
                <div>
                  <p className="mb-12">Mengetahui / Menyetujui,</p>
                  <p className="font-bold text-slate-800 border-t border-slate-400 pt-1 mx-4">
                    Koordinator Rombongan
                  </p>
                </div>
              </div>
            </div>

            <div className="col-span-5">
              <table className="w-full border-collapse border border-slate-300 text-xs">
                <tbody>
                  <tr>
                    <td className="border border-slate-300 px-3 py-2 text-slate-600">
                      Total Biaya Operasional
                    </td>
                    <td className="border border-slate-300 px-3 py-2 text-right font-bold text-slate-800 tabular-nums">
                      {formatRupiah(calc.operationalTotal)}
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-slate-300 px-3 py-2 text-slate-600">
                      Dana Cadangan / Tak Terduga
                    </td>
                    <td className="border border-slate-300 px-3 py-2 text-right font-semibold text-slate-800 tabular-nums">
                      {formatRupiah(calc.contingencyTotal)}
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-slate-300 px-3 py-2 text-slate-600">
                      Komisi / Kas Panitia (+ Pembulatan)
                    </td>
                    <td className="border border-slate-300 px-3 py-2 text-right font-semibold text-slate-800 tabular-nums">
                      {formatRupiah(calc.commissionTotal)}
                    </td>
                  </tr>
                  <tr className="bg-slate-100">
                    <td className="border border-slate-300 px-3 py-2.5 font-extrabold text-slate-900">
                      GRAND TOTAL PAKET
                    </td>
                    <td className="border border-slate-300 px-3 py-2.5 text-right font-extrabold text-slate-900 tabular-nums">
                      {formatRupiah(calc.finalGrandTotal)}
                    </td>
                  </tr>
                  <tr className="bg-amber-50">
                    <td className="border border-slate-300 px-3 py-2.5 font-extrabold text-[#4A0B17]">
                      ESTIMASI BIAYA PER PESERTA
                    </td>
                    <td className="border border-slate-300 px-3 py-2.5 text-right font-extrabold text-[#7A1326] text-sm tabular-nums">
                      {formatRupiah(calc.finalPerPax)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div className="mt-8 pt-3 border-t border-slate-200 text-center text-[10px] text-slate-500">
            @2026 TripCraft ID - RDA Tour Planner - Powered By : Radena Digital | All Right Reserved
          </div>
        </div>

        {/* Halaman Lampiran Terpisah: Manifest Umum &/atau Formasi Touring */}
        {(generalRosterList.length > 0 || rosterList.length > 0) && (() => {
          const combined = calculateCombinedRosterStats(generalRosterList, rosterList);
          return (
            <div className={`${pageCardClass} print-page-break space-y-6`}>
              <div className="border-b-2 border-[#7A1326] pb-3 flex items-start justify-between gap-4">
                <div>
                  <p className="text-[11px] font-bold text-[#7A1326] mb-0.5">
                    Lampiran Manifest Rombongan &amp; Armada
                  </p>
                  <h2 className="text-lg font-extrabold text-slate-900">
                    {state.tripTitle.trim() || 'Rencana Perjalanan Wisata Rombongan'}
                  </h2>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-xs font-extrabold text-[#7A1326]">
                    {orgName}
                  </p>
                  <p className="text-[11px] text-slate-600 tabular-nums">
                    Total {combined.totalPeople} Orang
                    {combined.general.groupCount > 0 ? ` · ${combined.general.groupCount} Armada` : ''}
                    {combined.touring.unitCount > 0 ? ` · ${combined.touring.unitCount} Kendaraan Touring` : ''}
                  </p>
                </div>
              </div>

              {generalRosterList.length > 0 && (
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-sm font-bold text-slate-700">
                      Manifest Peserta Rombongan (Umum / Bis / Pesawat)
                    </h3>
                    <span className="text-xs text-slate-600 tabular-nums">
                      {combined.general.participantCount} Peserta
                    </span>
                  </div>
                  <table className="w-full border-collapse border border-slate-300 text-xs">
                    <thead>
                      <tr className="bg-[#7A1326] text-amber-50">
                        <th className="border border-slate-300 px-2 py-2 text-center w-10">
                          No
                        </th>
                        <th className="border border-slate-300 px-2 py-2 text-left">
                          Nama Peserta
                        </th>
                        <th className="border border-slate-300 px-2 py-2 text-left">
                          Armada / Penerbangan
                        </th>
                        <th className="border border-slate-300 px-2 py-2 text-left">
                          Kursi / Kamar / Kode
                        </th>
                        <th className="border border-slate-300 px-2 py-2 text-left w-28">
                          No. HP
                        </th>
                        <th className="border border-slate-300 px-2 py-2 text-left">
                          Keterangan
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {generalRosterList.map((r, index) => (
                        <tr key={r.id}>
                          <td className="border border-slate-300 px-2 py-1.5 text-center font-semibold tabular-nums">
                            {index + 1}
                          </td>
                          <td className="border border-slate-300 px-2 py-1.5 font-bold text-slate-800">
                            {r.participantName || '-'}
                          </td>
                          <td className="border border-slate-300 px-2 py-1.5">
                            {r.transportGroup || '-'}
                          </td>
                          <td className="border border-slate-300 px-2 py-1.5 font-medium tabular-nums">
                            {r.seatOrRoom || '-'}
                          </td>
                          <td className="border border-slate-300 px-2 py-1.5 tabular-nums">
                            {r.phone || '-'}
                          </td>
                          <td className="border border-slate-300 px-2 py-1.5">
                            {r.notes || '-'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {rosterList.length > 0 && (
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-sm font-bold text-slate-700">
                      Daftar Rombongan &amp; Kendaraan Touring
                    </h3>
                    <span className="text-xs text-slate-600 tabular-nums">
                      {combined.touring.unitCount} Kendaraan · {combined.touring.totalPeople} Orang
                    </span>
                  </div>
                  <table className="w-full border-collapse border border-slate-300 text-xs">
                    <thead>
                      <tr className="bg-[#7A1326] text-amber-50">
                        <th className="border border-slate-300 px-2 py-2 text-center w-10">
                          No
                        </th>
                        <th className="border border-slate-300 px-2 py-2 text-left">
                          Nama Rider / Driver
                        </th>
                        <th className="border border-slate-300 px-2 py-2 text-left">
                          Penumpang / Boncenger
                        </th>
                        <th className="border border-slate-300 px-2 py-2 text-left">
                          Jenis Kendaraan
                        </th>
                        <th className="border border-slate-300 px-2 py-2 text-center w-28">
                          No. Plat
                        </th>
                        <th className="border border-slate-300 px-2 py-2 text-left">
                          Keterangan / Posisi
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {rosterList.map((r, index) => (
                        <tr key={r.id}>
                          <td className="border border-slate-300 px-2 py-1.5 text-center font-semibold tabular-nums">
                            {index + 1}
                          </td>
                          <td className="border border-slate-300 px-2 py-1.5 font-bold text-slate-800">
                            {r.riderName || '-'}
                          </td>
                          <td className="border border-slate-300 px-2 py-1.5">
                            {r.passengerName || '-'}
                          </td>
                          <td className="border border-slate-300 px-2 py-1.5">
                            {r.vehicleType || '-'}
                          </td>
                          <td className="border border-slate-300 px-2 py-1.5 text-center font-bold tabular-nums">
                            {r.plateNumber || '-'}
                          </td>
                          <td className="border border-slate-300 px-2 py-1.5">
                            {r.notes || '-'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="pt-3 border-t border-slate-200 text-center text-[10px] text-slate-500">
                @2026 TripCraft ID - RDA Tour Planner - Powered By : Radena Digital | All Right Reserved
              </div>
            </div>
          );
        })()}
      </div>
    );
  }
);

PrintReport.displayName = 'PrintReport';
