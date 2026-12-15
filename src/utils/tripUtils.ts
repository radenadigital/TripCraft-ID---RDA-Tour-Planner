import {
  BusinessProfile,
  CostCategory,
  CostItem,
  GeneralRosterEntry,
  RosterEntry,
  TravelRouteOption,
  TripCalculation,
  TripPlanState,
} from '../types/trip';

export const STORAGE_KEY = 'tripcraft_id_planner_v1';
export const THEME_STORAGE_KEY = 'tripcraft_theme';

export function uid(): string {
  return 'item_' + Math.random().toString(36).substring(2, 9);
}

export function formatRupiah(amount: number): string {
  const num = Math.round(Number(amount) || 0);
  return 'Rp ' + num.toLocaleString('id-ID');
}

export function addDaysToIsoDate(isoStr: string, daysToAdd: number): string {
  if (!isoStr) return '';
  const parts = isoStr.split('-');
  if (parts.length !== 3) return '';
  const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  if (Number.isNaN(d.getTime())) return '';
  d.setDate(d.getDate() + daysToAdd);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function formatIndoDate(
  isoStr: string,
  mode: 'numeric' | 'short' | 'full' = 'short'
): string {
  if (!isoStr) return 'Belum ditentukan';
  const parts = isoStr.split('-');
  if (parts.length !== 3) return isoStr;
  const year = Number(parts[0]);
  const monthIdx = Number(parts[1]) - 1;
  const day = Number(parts[2]);

  const namaHari = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const bulanPendek = [
    'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
    'Jul', 'Agt', 'Sep', 'Okt', 'Nov', 'Des',
  ];
  const bulanPenuh = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
  ];

  const dateObj = new Date(year, monthIdx, day);
  if (Number.isNaN(dateObj.getTime())) return isoStr;

  if (mode === 'numeric') {
    return `${String(day).padStart(2, '0')}/${String(monthIdx + 1).padStart(2, '0')}/${year}`;
  }
  if (mode === 'full') {
    const hari = namaHari[dateObj.getDay()];
    return `${hari}, ${day} ${bulanPenuh[monthIdx]} ${year}`;
  }
  return `${String(day).padStart(2, '0')} ${bulanPendek[monthIdx]} ${year}`;
}

export function parseIndoDateToIso(str: string): string | null {
  if (!str) return null;
  const clean = str.trim().replace(/[-.]/g, '/');
  const match = clean.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!match) return null;
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31 || year < 1900 || year > 2100) {
    return null;
  }
  const dateObj = new Date(year, month - 1, day);
  if (
    dateObj.getFullYear() !== year ||
    dateObj.getMonth() !== month - 1 ||
    dateObj.getDate() !== day
  ) {
    return null;
  }
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function getDemoState(): TripPlanState {
  const futureDate = new Date();
  futureDate.setDate(futureDate.getDate() + 14);
  const y = futureDate.getFullYear();
  const m = String(futureDate.getMonth() + 1).padStart(2, '0');
  const day = String(futureDate.getDate()).padStart(2, '0');
  const isoDate = `${y}-${m}-${day}`;
  const isoEndDate = addDaysToIsoDate(isoDate, 1);

  return {
    tripTitle: 'Outing & Gathering Keluarga Besar Kantor — Bandung Seru',
    tripDestination: 'Lembang & Ciwidey, Bandung - Jawa Barat',
    tripDate: isoDate,
    tripEndDate: isoEndDate,
    departureTime: '05:30',
    returnTime: '20:00',
    tripDays: 2,
    tripNights: 1,
    payingPax: 45,
    freePax: 5,
    tripNotes: [
      '• Titik kumpul di Halaman Parkir Kantor pukul 05.30 WIB.',
      '• Harga paket sudah termasuk transportasi AC, penginapan 1 malam, dan makan 4x.',
      '• Termasuk tiket masuk objek wisata, dokumentasi foto/video, dan P3K.',
    ].join('\n'),
    commissionType: 'percent',
    commissionValue: 10,
    contingencyType: 'percent',
    contingencyValue: 5,
    roundingMode: '5000',
    items: {
      transport: [
        { id: uid(), name: 'Sewa Big Bus Pariwisata (50 Seat)', qty: 1, price: 4200000, mult: 2, multLabel: 'Hari' },
        { id: uid(), name: 'Estimasi BBM / Solar PP & Lokal', qty: 1, price: 1500000, mult: 1, multLabel: 'Paket' },
        { id: uid(), name: 'Saldo E-Toll Cipularang & Tol Dalam Kota', qty: 1, price: 450000, mult: 1, multLabel: 'PP' },
        { id: uid(), name: 'Parkir Objek Wisata & Tip Sopir + Kernet', qty: 1, price: 750000, mult: 1, multLabel: 'Paket' },
      ],
      accommodation: [
        { id: uid(), name: 'Hotel Bintang 3 Lembang (Kamar Peserta Isi 3)', qty: 15, price: 480000, mult: 1, multLabel: 'Malam' },
        { id: uid(), name: 'Kamar Panitia & Kru Bis', qty: 3, price: 420000, mult: 1, multLabel: 'Malam' },
      ],
      tickets: [
        { id: uid(), name: 'Tiket Masuk Floating Market Lembang', qty: 50, price: 35000, mult: 1, multLabel: 'Kali' },
        { id: uid(), name: 'Tiket Terusan Kawah Putih Ciwidey', qty: 50, price: 85000, mult: 1, multLabel: 'Kali' },
        { id: uid(), name: 'Jasa Tour Leader / Pemandu Lokal', qty: 1, price: 450000, mult: 2, multLabel: 'Hari' },
      ],
      consumption: [
        { id: uid(), name: 'Makan Rombongan (Siang & Malam Resto Lokal)', qty: 50, price: 38000, mult: 3, multLabel: 'Kali' },
        { id: uid(), name: 'Snack Box Keberangkatan & Air Mineral Dus', qty: 50, price: 18000, mult: 1, multLabel: 'Paket' },
        { id: uid(), name: 'Spanduk Bis, Obat P3K & Dokumentasi', qty: 1, price: 650000, mult: 1, multLabel: 'Paket' },
      ],
    },
    routes: [
      {
        id: uid(),
        direction: 'departure',
        name: 'Jalur Tol Cipularang (Rekomendasi Bus Besar)',
        isPrimary: true,
        origin: 'Halaman Kantor Pusat, Jakarta',
        destination: 'Lembang & Ciwidey, Bandung',
        checkpoints: [
          'Tol Jakarta–Cikampek (Rest Area KM 57)',
          'Simpang Susun Cikunir / Purwakarta',
          'Exit Tol Pasteur → Setiabudi',
        ],
        distanceKm: '168 km',
        durationText: '3 jam 30 menit',
        roadCondition: 'Tol penuh & arteri lebar, aman untuk Big Bus 50 seat',
        notes: 'Rute berangkat tercepat dan paling nyaman untuk rombongan pagi hari.',
      },
      {
        id: uid(),
        direction: 'departure',
        name: 'Alternatif 1: Jalur Puncak – Cianjur – Padalarang',
        isPrimary: false,
        origin: 'Halaman Kantor Pusat, Jakarta',
        destination: 'Lembang & Ciwidey, Bandung',
        checkpoints: [
          'Tol Jagorawi (Exit Ciawi)',
          'Puncak Pass & Cipanas',
          'Cianjur Kota → Padalarang',
        ],
        distanceKm: '178 km',
        durationText: '4 jam 45 menit',
        roadCondition: 'Menanjak & berkelok, perhatikan jam buka-tutup (one-way) Puncak',
        notes: 'Digunakan jika Tol Cikampek–Cipularang mengalami kemacetan panjang atau perbaikan.',
      },
      {
        id: uid(),
        direction: 'departure',
        name: 'Alternatif 2: Jalur Tol Cipali – Subang – Ciater',
        isPrimary: false,
        origin: 'Halaman Kantor Pusat, Jakarta',
        destination: 'Lembang, Bandung',
        checkpoints: [
          'Tol Cipali (Rest Area KM 102)',
          'Exit Tol Subang → Jalancagak',
          'Pemandian Air Panas Ciater → Cikole',
        ],
        distanceKm: '185 km',
        durationText: '4 jam 15 menit',
        roadCondition: 'Tanjakan Emen (ekstra hati-hati), pemandangan kebun teh',
        notes: 'Akses langsung ke Bandung Utara / Lembang tanpa melewati pusat kota Bandung.',
      },
      {
        id: uid(),
        direction: 'return',
        name: 'Jalur Tol Soroja – Cipularang – Jakarta',
        isPrimary: true,
        origin: 'Kawah Putih Ciwidey & Pusat Oleh-Oleh, Bandung',
        destination: 'Halaman Kantor Pusat, Jakarta',
        checkpoints: [
          'Gerbang Tol Soreang (Soroja)',
          'Simpang Susun Padaleunyi → Tol Cipularang',
          'Rest Area KM 88 B / KM 62 B (Ishoma)',
        ],
        distanceKm: '192 km',
        durationText: '4 jam 00 menit',
        roadCondition: 'Tol penuh setelah keluar Ciwidey, nyaman untuk kepulangan sore/malam',
        notes: 'Rute pulang utama setelah berbelanja di pusat oleh-oleh Bandung.',
      },
      {
        id: uid(),
        direction: 'return',
        name: 'Alternatif Pulang 1: Jalur Arteri Padalarang – Purwakarta',
        isPrimary: false,
        origin: 'Bandung Barat / Padalarang',
        destination: 'Halaman Kantor Pusat, Jakarta',
        checkpoints: [
          'Arteri Padalarang → Cikalong Wetan',
          'Purwakarta Kota → Gerbang Tol Sadang',
          'Tol Jakarta–Cikampek',
        ],
        distanceKm: '198 km',
        durationText: '5 jam 10 menit',
        roadCondition: 'Jalan nasional 2 arah cukup padat saat akhir pekan',
        notes: 'Cadangan bila ruas Tol Cipularang KM 90–70 padat merayap arah Jakarta.',
      },
      {
        id: uid(),
        direction: 'return',
        name: 'Alternatif Pulang 2: Jalur Cianjur – Puncak – Jagorawi',
        isPrimary: false,
        origin: 'Ciwidey / Bandung Selatan',
        destination: 'Halaman Kantor Pusat, Jakarta',
        checkpoints: [
          'Padalarang → Cianjur Kota',
          'Puncak Pass (Cek jadwal One-Way arah Jakarta)',
          'Ciawi → Tol Jagorawi',
        ],
        distanceKm: '188 km',
        durationText: '5 jam 30 menit',
        roadCondition: 'Turunan panjang Puncak, pastikan kondisi rem kendaraan prima',
        notes: 'Opsi pulang jika jadwal one-way Puncak menuju arah Jakarta sedang dibuka.',
      },
    ],
    itinerary: {
      1: [
        { id: uid(), time: '05:30', place: 'Kumpul & Berangkat dari Titik Pertemuan', note: 'Pembagian snack box & briefing singkat' },
        { id: uid(), time: '09:30', place: 'Floating Market Lembang', note: 'Wisata kuliner & wahana keluarga' },
        { id: uid(), time: '12:30', place: 'Makan Siang di Resto Lokal Lembang', note: 'Sekaligus ishoma' },
        { id: uid(), time: '15:00', place: 'Check-in Hotel Lembang & Istirahat', note: 'Pembagian kunci kamar peserta' },
        { id: uid(), time: '19:00', place: 'Makan Malam Bersama & Acara Keakraban', note: 'Games ringan & pembagian doorprize' },
      ],
      2: [
        { id: uid(), time: '07:00', place: 'Sarapan di Hotel & Check-out', note: 'Bagasi dimasukkan ke bagasi bis' },
        { id: uid(), time: '09:30', place: 'Kawah Putih Ciwidey', note: 'Foto rombongan & eksplorasi kawah' },
        { id: uid(), time: '13:00', place: 'Makan Siang & Pusat Oleh-Oleh Bandung', note: 'Belanja buah tangan khas' },
        { id: uid(), time: '15:30', place: 'Perjalanan Pulang Menuju Kota Asal', note: 'Estimasi tiba pukul 20.00 WIB' },
      ],
    },
    roster: [
      { id: uid(), riderName: 'Andi Pratama', passengerName: 'Rina Marlina', vehicleType: 'R2 - Yamaha NMAX 155', plateNumber: 'B 4512 KXY', notes: 'Road Captain (RC) • 0812-3456-7890' },
      { id: uid(), riderName: 'Budi Santoso', passengerName: '-', vehicleType: 'R2 - Honda ADV 160', plateNumber: 'D 6789 ABC', notes: 'Safety Officer / Voorijder' },
      { id: uid(), riderName: 'Deni Kurniawan', passengerName: 'Siti Aminah, Rafi (Anak)', vehicleType: 'R4 - Toyota Innova Reborn', plateNumber: 'B 1928 KLM', notes: 'Mobil Logistik & P3K' },
      { id: uid(), riderName: 'Eko Wijaya', passengerName: 'Fajar Nugroho', vehicleType: 'R2 - Honda PCX 160', plateNumber: 'F 3341 ZXC', notes: 'Sweeper (Penutup Barisan)' },
    ],
    generalRoster: [
      { id: uid(), participantName: 'Hendra Wijaya', transportGroup: 'Bus 1 - Big Bus 50 Seat', seatOrRoom: 'Kursi 01 / Kamar 201', phone: '0812-3456-7890', notes: 'Tour Leader / Ketua Panitia' },
      { id: uid(), participantName: 'Nadia Kusuma', transportGroup: 'Bus 1 - Big Bus 50 Seat', seatOrRoom: 'Kursi 02 / Kamar 202', phone: '0813-9876-5432', notes: 'Sekretaris & Absensi Peserta' },
      { id: uid(), participantName: 'Rahmat Hidayat', transportGroup: 'Bus 1 - Big Bus 50 Seat', seatOrRoom: 'Kursi 05 / Kamar 203', phone: '0815-1122-3344', notes: 'Peserta (Dewasa)' },
      { id: uid(), participantName: 'Dewi Anggraini', transportGroup: 'Bus 1 - Big Bus 50 Seat', seatOrRoom: 'Kursi 06 / Kamar 203', phone: '0817-2233-4455', notes: 'Peserta · Menu non-pedas' },
      { id: uid(), participantName: 'Bagas Permana', transportGroup: 'Bus 1 - Big Bus 50 Seat', seatOrRoom: 'Kursi 07 / Kamar 204', phone: '0818-5566-7788', notes: 'Peserta · Tim Dokumentasi' },
    ],
  };
}

export function getBlankResetState(): TripPlanState {
  return {
    tripTitle: '',
    tripDestination: '',
    tripDate: '',
    tripEndDate: '',
    departureTime: '',
    returnTime: '',
    tripDays: 1,
    tripNights: 0,
    payingPax: 2,
    freePax: 0,
    tripNotes: '',
    commissionType: 'percent',
    commissionValue: 0,
    contingencyType: 'percent',
    contingencyValue: 0,
    roundingMode: 'none',
    items: {
      transport: [],
      accommodation: [],
      tickets: [],
      consumption: [],
    },
    routes: [],
    itinerary: {
      1: [],
    },
    roster: [],
    generalRoster: [],
  };
}

export function calculateRosterStats(roster: RosterEntry[]): {
  unitCount: number;
  totalPeople: number;
} {
  const list = roster || [];
  let totalPeople = 0;

  list.forEach((item) => {
    if ((item.riderName || '').trim()) {
      totalPeople += 1;
    }
    const passRaw = (item.passengerName || '').trim();
    const passLower = passRaw.toLowerCase();
    if (
      passRaw &&
      passRaw !== '-' &&
      passLower !== 'tidak ada' &&
      passLower !== 'solo'
    ) {
      const passengers = passRaw
        .split(',')
        .map((p) => p.trim())
        .filter((p) => p && p !== '-');
      totalPeople += passengers.length;
    }
  });

  return {
    unitCount: list.length,
    totalPeople,
  };
}

export function calculateGeneralRosterStats(generalRoster?: GeneralRosterEntry[]): {
  participantCount: number;
  groupCount: number;
  rowCount: number;
} {
  const list = generalRoster || [];
  const groups = new Set<string>();
  let participantCount = 0;

  list.forEach((item) => {
    if ((item.participantName || '').trim()) {
      participantCount += 1;
    }
    const g = (item.transportGroup || '').trim();
    if (g && g !== '-') {
      groups.add(g.toLowerCase());
    }
  });

  return {
    participantCount,
    groupCount: groups.size,
    rowCount: list.length,
  };
}

export function calculateCombinedRosterStats(
  generalRoster: GeneralRosterEntry[] | undefined,
  touringRoster: RosterEntry[] | undefined
) {
  const general = calculateGeneralRosterStats(generalRoster);
  const touring = calculateRosterStats(touringRoster || []);
  return {
    general,
    touring,
    totalPeople: general.participantCount + touring.totalPeople,
    totalEntries: general.rowCount + touring.unitCount,
  };
}

export function sumCategoryItems(items: CostItem[]): number {
  return items.reduce((acc, item) => {
    return acc + (Number(item.qty) || 0) * (Number(item.price) || 0) * (Number(item.mult) || 1);
  }, 0);
}

export function calculateTripTotals(state: TripPlanState): TripCalculation {
  const transportTotal = sumCategoryItems(state.items.transport || []);
  const accommodationTotal = sumCategoryItems(state.items.accommodation || []);
  const ticketsTotal = sumCategoryItems(state.items.tickets || []);
  const consumptionTotal = sumCategoryItems(state.items.consumption || []);

  const operationalTotal =
    transportTotal + accommodationTotal + ticketsTotal + consumptionTotal;

  const payingPax = Math.max(2, Math.floor(Number(state.payingPax) || 2));
  const freePax = Math.max(0, Math.floor(Number(state.freePax) || 0));
  const totalAllPax = payingPax + freePax;

  let contingencyTotal = 0;
  if (state.contingencyType === 'percent') {
    contingencyTotal = operationalTotal * ((Number(state.contingencyValue) || 0) / 100);
  } else {
    contingencyTotal = Number(state.contingencyValue) || 0;
  }

  let commissionBaseTotal = 0;
  if (state.commissionType === 'percent') {
    commissionBaseTotal = operationalTotal * ((Number(state.commissionValue) || 0) / 100);
  } else if (state.commissionType === 'per_pax') {
    commissionBaseTotal = payingPax * (Number(state.commissionValue) || 0);
  } else {
    commissionBaseTotal = Number(state.commissionValue) || 0;
  }

  const rawGrandTotal = operationalTotal + contingencyTotal + commissionBaseTotal;
  const rawPerPax = rawGrandTotal / payingPax;

  const roundStep = state.roundingMode === 'none' ? 0 : parseInt(state.roundingMode, 10) || 0;
  let finalPerPax = rawPerPax;
  if (roundStep > 0 && rawPerPax > 0) {
    finalPerPax = Math.ceil(rawPerPax / roundStep) * roundStep;
  }

  const finalGrandTotal = roundStep > 0 ? finalPerPax * payingPax : rawGrandTotal;
  const roundingSurplus = Math.max(0, finalGrandTotal - rawGrandTotal);
  const commissionTotal = commissionBaseTotal + roundingSurplus;

  const baseDivisor = rawGrandTotal > 0 ? rawGrandTotal : 1;
  const pTrans = rawGrandTotal > 0 ? Math.round((transportTotal / baseDivisor) * 100) : 0;
  const pAccom = rawGrandTotal > 0 ? Math.round((accommodationTotal / baseDivisor) * 100) : 0;
  const pTick = rawGrandTotal > 0 ? Math.round((ticketsTotal / baseDivisor) * 100) : 0;
  const pCons = rawGrandTotal > 0 ? Math.round((consumptionTotal / baseDivisor) * 100) : 0;
  const pComm = rawGrandTotal > 0 ? Math.max(0, 100 - (pTrans + pAccom + pTick + pCons)) : 0;

  return {
    transportTotal,
    accommodationTotal,
    ticketsTotal,
    consumptionTotal,
    operationalTotal,
    contingencyTotal,
    commissionBaseTotal,
    roundingSurplus,
    commissionTotal,
    rawGrandTotal,
    finalGrandTotal,
    finalPerPax,
    payingPax,
    freePax,
    totalAllPax,
    percentages: {
      transport: pTrans,
      accommodation: pAccom,
      tickets: pTick,
      consumption: pCons,
      commissionAndReserve: pComm,
    },
  };
}

export function formatRouteChain(route: TravelRouteOption): string {
  const stops = [
    route.origin.trim(),
    ...(route.checkpoints || []).map((c) => c.trim()).filter(Boolean),
    route.destination.trim(),
  ].filter(Boolean);
  return stops.join(' → ');
}

export function buildWhatsAppSummary(
  state: TripPlanState,
  calc: TripCalculation,
  profile?: BusinessProfile
): string {
  const title = state.tripTitle.trim() || 'Rencana Wisata Rombongan';
  const dest = state.tripDestination.trim() || '-';
  const tglBerangkatBase = formatIndoDate(state.tripDate, 'full');
  const tglPulangBase = formatIndoDate(state.tripEndDate, 'full');
  const tglBerangkat = state.departureTime?.trim()
    ? `${tglBerangkatBase} · Pukul ${state.departureTime.trim()}`
    : tglBerangkatBase;
  const tglPulang = state.returnTime?.trim()
    ? `${tglPulangBase} · Estimasi ${state.returnTime.trim()}`
    : tglPulangBase;

  const routeLines: string[] = [];
  const routesList = state.routes || [];
  if (routesList.length > 0) {
    const appendDirectionLines = (
      heading: string,
      dirRoutes: TravelRouteOption[]
    ) => {
      if (dirRoutes.length === 0) return;
      routeLines.push(`*${heading}:*`);
      const ordered = [
        ...dirRoutes.filter((r) => r.isPrimary),
        ...dirRoutes.filter((r) => !r.isPrimary),
      ];
      let altIdx = 1;
      ordered.forEach((route) => {
        const label = route.isPrimary ? 'Rute Utama' : `Alternatif ${altIdx++}`;
        const routeName = route.name.trim() || label;
        const metaParts = [route.distanceKm.trim(), route.durationText.trim()].filter(Boolean);
        const metaStr = metaParts.length > 0 ? ` (${metaParts.join(' · ')})` : '';
        routeLines.push(`• *${label}:* ${routeName}${metaStr}`);
        const chain = formatRouteChain(route);
        if (chain) {
          routeLines.push(`  Jalur: ${chain}`);
        }
        if (route.roadCondition.trim()) {
          routeLines.push(`  Kondisi: ${route.roadCondition.trim()}`);
        }
      });
    };

    const depRoutes = routesList.filter((r) => (r.direction ?? 'departure') === 'departure');
    const retRoutes = routesList.filter((r) => r.direction === 'return');
    appendDirectionLines('RUTE KEBERANGKATAN', depRoutes);
    if (depRoutes.length > 0 && retRoutes.length > 0) {
      routeLines.push('');
    }
    appendDirectionLines('RUTE KEMBALI / PULANG', retRoutes);
  }

  const itineraryLines: string[] = [];
  const totalDays = Math.max(1, state.tripDays || 1);
  for (let d = 1; d <= totalDays; d++) {
    const dayItems = state.itinerary?.[d] || [];
    if (dayItems.length > 0) {
      itineraryLines.push(`*Hari ${d}:*`);
      dayItems.forEach((act) => {
        const timePart = act.time ? `${act.time} - ` : '';
        itineraryLines.push(`  • ${timePart}${act.place || 'Kegiatan wisata'}`);
      });
    }
  }

  const businessName =
    profile?.businessName?.trim() || 'TripCraft ID - RDA Tour Planner';
  const contactParts = [
    profile?.phone?.trim() ? `WA: ${profile.phone.trim()}` : '',
    profile?.website?.trim() || '',
  ].filter(Boolean);
  const hasBank = Boolean(
    profile?.bankName?.trim() || profile?.bankAccountNumber?.trim()
  );
  const bankLine = hasBank
    ? [
        profile?.bankName?.trim(),
        profile?.bankAccountNumber?.trim(),
        profile?.bankAccountHolder?.trim()
          ? `a.n. ${profile.bankAccountHolder.trim()}`
          : '',
      ]
        .filter(Boolean)
        .join(' · ')
    : '';

  return [
    `*${title.toUpperCase()}*`,
    `Tujuan: ${dest}`,
    `Berangkat: ${tglBerangkat}`,
    `Pulang: ${tglPulang}`,
    `Durasi: ${state.tripDays} Hari ${state.tripNights} Malam`,
    `Peserta: ${calc.payingPax} orang (+ ${calc.freePax} panitia)`,
    `--------------------------------`,
    `• Transportasi: ${formatRupiah(calc.transportTotal)}`,
    `• Penginapan: ${formatRupiah(calc.accommodationTotal)}`,
    `• Tiket Wisata: ${formatRupiah(calc.ticketsTotal)}`,
    `• Konsumsi & Lainnya: ${formatRupiah(calc.consumptionTotal)}`,
    `• Panitia/Survey & Cadangan: ${formatRupiah(calc.contingencyTotal + calc.commissionTotal)}`,
    `--------------------------------`,
    `*Total Anggaran: ${formatRupiah(calc.finalGrandTotal)}*`,
    `*Estimasi Biaya per Peserta: ${formatRupiah(calc.finalPerPax)} / orang*`,
    ...(routeLines.length > 0
      ? ['', ...routeLines]
      : []),
    ...(itineraryLines.length > 0
      ? ['', '*RENCANA PERJALANAN:*', ...itineraryLines]
      : []),
    ...(state.tripNotes.trim()
      ? ['', '*CATATAN & TITIK KUMPUL:*', state.tripNotes.trim()]
      : []),
    ...(bankLine ? ['', '*REKENING PEMBAYARAN:*', bankLine] : []),
    ``,
    `Disusun oleh ${businessName}${contactParts.length > 0 ? ` (${contactParts.join(' · ')})` : ''}`,
  ].join('\n');
}

export const CATEGORY_META: Record<
  CostCategory,
  {
    title: string;
    shortTitle: string;
    subtitle: string;
    defaultItem: () => Omit<CostItem, 'id'>;
    defaultMultLabel: string;
  }
> = {
  transport: {
    title: 'Transportasi & Perjalanan',
    shortTitle: 'Transport',
    subtitle: 'Sewa bis/hiace, BBM, saldo e-toll, parkir & tip kru',
    defaultMultLabel: 'Hari',
    defaultItem: () => ({
      name: 'Sewa Kendaraan / Biaya Jalan',
      qty: 1,
      price: 500000,
      mult: 1,
      multLabel: 'Hari',
    }),
  },
  accommodation: {
    title: 'Penginapan & Akomodasi',
    shortTitle: 'Hotel',
    subtitle: 'Hotel, villa, glamping, atau homestay (kosongkan jika PP)',
    defaultMultLabel: 'Malam',
    defaultItem: () => ({
      name: 'Kamar Hotel / Penginapan',
      qty: 10,
      price: 400000,
      mult: 1,
      multLabel: 'Malam',
    }),
  },
  tickets: {
    title: 'Tiket Objek Wisata & Wahana',
    shortTitle: 'Wisata',
    subtitle: 'Tiket masuk tempat wisata, wahana, atau pemandu lokal',
    defaultMultLabel: 'Kali',
    defaultItem: () => ({
      name: 'Tiket Masuk Objek Wisata',
      qty: 20,
      price: 50000,
      mult: 1,
      multLabel: 'Kali',
    }),
  },
  consumption: {
    title: 'Konsumsi & Perlengkapan',
    shortTitle: 'Konsumsi',
    subtitle: 'Makan siang/malam, snack, air mineral, spanduk, dokumentasi & P3K',
    defaultMultLabel: 'Kali',
    defaultItem: () => ({
      name: 'Paket Makan / Konsumsi',
      qty: 20,
      price: 35000,
      mult: 1,
      multLabel: 'Kali',
    }),
  },
};
