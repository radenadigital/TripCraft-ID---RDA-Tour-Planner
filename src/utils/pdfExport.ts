import { jsPDF } from 'jspdf';
import autoTable, { RowInput } from 'jspdf-autotable';
import { BusinessProfile, CostCategory, TripCalculation, TripPlanState } from '../types/trip';
import {
  addDaysToIsoDate,
  calculateCombinedRosterStats,
  formatIndoDate,
  formatRouteChain,
  formatRupiah,
} from './tripUtils';

const PDF_CATEGORIES: { key: CostCategory; title: string }[] = [
  { key: 'transport', title: 'A. Transportasi & Perjalanan' },
  { key: 'accommodation', title: 'B. Penginapan & Akomodasi' },
  { key: 'tickets', title: 'C. Tiket Objek Wisata & Wahana' },
  { key: 'consumption', title: 'D. Konsumsi & Perlengkapan Rombongan' },
];

function sanitizePdfText(text: string): string {
  return (text || '')
    .replace(/→/g, ' -> ')
    .replace(/[–—]/g, '-')
    .replace(/•/g, '-')
    .replace(/·/g, '|')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function sanitizePdfMultiline(text: string): string {
  return (text || '')
    .split('\n')
    .map((line) =>
      line
        .replace(/→/g, ' -> ')
        .replace(/[–—]/g, '-')
        .replace(/•/g, '-')
        .replace(/·/g, '|')
    )
    .join('\n')
    .trim();
}

function buildPdfFilename(title: string): string {
  const slug = (title || 'Laporan-Paket-Wisata')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return `TripCraft-ID_${slug || 'laporan-paket-wisata'}.pdf`;
}

function getLastTableY(doc: jsPDF, fallbackY: number): number {
  const internalDoc = doc as unknown as { lastAutoTable?: { finalY?: number } };
  return internalDoc.lastAutoTable?.finalY ?? fallbackY;
}

export function generateTripPdf(
  state: TripPlanState,
  calc: TripCalculation,
  profile?: BusinessProfile
): { filename: string } {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 14;
  const contentWidth = pageWidth - marginX * 2;

  const maroon: [number, number, number] = [122, 19, 38];
  const deepMaroon: [number, number, number] = [74, 11, 23];
  const warmBg: [number, number, number] = [255, 249, 236];
  const softSlate: [number, number, number] = [248, 250, 252];
  const borderGray: [number, number, number] = [203, 213, 225];
  const slateText: [number, number, number] = [15, 23, 42];
  const mutedText: [number, number, number] = [71, 85, 105];

  const now = new Date();
  const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

  const orgName = sanitizePdfText(
    profile?.businessName?.trim() || 'TripCraft ID - RDA Tour Planner'
  );
  const orgTagline = sanitizePdfText(profile?.tagline?.trim() || '');
  const orgContact = [
    profile?.phone?.trim() || '',
    profile?.email?.trim() || '',
    profile?.website?.trim() || '',
  ]
    .map((x) => sanitizePdfText(x))
    .filter(Boolean)
    .join(' | ');
  const orgAddress = sanitizePdfText(profile?.address?.trim() || '');

  // Header Block
  let cursorY = 14;
  let titleLeftX = marginX;
  let logoBottomY = cursorY;

  if (profile?.logoDataUrl && profile.logoDataUrl.startsWith('data:image/')) {
    try {
      const imgType = profile.logoDataUrl.includes('image/jpeg') ? 'JPEG' : 'PNG';
      doc.addImage(profile.logoDataUrl, imgType, marginX, cursorY - 2, 14, 14);
      titleLeftX = marginX + 17;
      logoBottomY = cursorY + 13;
    } catch {
      titleLeftX = marginX;
    }
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...maroon);
  doc.text('Rencana Anggaran Biaya (RAB) & Proposal Paket Wisata', titleLeftX, cursorY);

  doc.setFontSize(9.5);
  doc.text(orgName, pageWidth - marginX, cursorY, {
    align: 'right',
  });

  cursorY += 5.5;
  doc.setFontSize(15);
  doc.setTextColor(...slateText);
  const titleLines = doc.splitTextToSize(
    sanitizePdfText(state.tripTitle.trim() || 'Rencana Perjalanan Wisata Rombongan'),
    contentWidth - (titleLeftX - marginX) - 52
  );
  doc.text(titleLines, titleLeftX, cursorY);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...mutedText);
  let rightY = cursorY;
  if (orgTagline) {
    doc.text(orgTagline, pageWidth - marginX, rightY, { align: 'right' });
    rightY += 3.8;
  }
  if (orgContact) {
    doc.text(orgContact, pageWidth - marginX, rightY, { align: 'right' });
    rightY += 3.8;
  }
  doc.text(
    `Dicetak: ${sanitizePdfText(formatIndoDate(todayIso, 'full'))}`,
    pageWidth - marginX,
    rightY,
    { align: 'right' }
  );

  cursorY += titleLines.length * 5.8 + 0.5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(...mutedText);
  doc.text(
    sanitizePdfText(state.tripDestination.trim() || 'Destinasi Wisata'),
    titleLeftX,
    cursorY
  );
  if (orgAddress) {
    cursorY += 4;
    doc.setFontSize(7.5);
    doc.text(orgAddress, titleLeftX, cursorY);
  }

  cursorY = Math.max(cursorY + 3.5, logoBottomY);
  doc.setDrawColor(...maroon);
  doc.setLineWidth(0.7);
  doc.line(marginX, cursorY, pageWidth - marginX, cursorY);

  // Info & Highlight Row
  cursorY += 5;
  const leftBoxW = contentWidth * 0.65;
  const gapW = 4;
  const rightBoxW = contentWidth - leftBoxW - gapW;
  const infoBoxH = 26;

  doc.setFillColor(...softSlate);
  doc.setDrawColor(...borderGray);
  doc.setLineWidth(0.3);
  doc.roundedRect(marginX, cursorY, leftBoxW, infoBoxH, 2, 2, 'FD');

  doc.setFillColor(...warmBg);
  doc.setDrawColor(245, 158, 11);
  doc.roundedRect(marginX + leftBoxW + gapW, cursorY, rightBoxW, infoBoxH, 2, 2, 'FD');

  const depTimeSuffix = state.departureTime?.trim()
    ? ` (${state.departureTime.trim()})`
    : '';
  const retTimeSuffix = state.returnTime?.trim()
    ? ` (Est. ${state.returnTime.trim()})`
    : '';

  const col1X = marginX + 3.5;
  const col2X = marginX + leftBoxW * 0.5 + 2;

  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...mutedText);
  doc.text('Tanggal Berangkat:', col1X, cursorY + 5);
  doc.text('Tanggal Kepulangan:', col2X, cursorY + 5);
  doc.text('Durasi Perjalanan:', col1X, cursorY + 15.5);
  doc.text('Rombongan:', col2X, cursorY + 15.5);

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...slateText);
  doc.text(
    sanitizePdfText(`${formatIndoDate(state.tripDate, 'short')}${depTimeSuffix}`),
    col1X,
    cursorY + 9.5
  );
  doc.text(
    sanitizePdfText(`${formatIndoDate(state.tripEndDate, 'short')}${retTimeSuffix}`),
    col2X,
    cursorY + 9.5
  );
  doc.text(
    `${state.tripDays} Hari ${state.tripNights} Malam`,
    col1X,
    cursorY + 20
  );
  doc.text(
    `${calc.payingPax} Peserta + ${calc.freePax} Panitia`,
    col2X,
    cursorY + 20
  );

  // Highlight Card Text
  const rightEndX = marginX + contentWidth - 3.5;
  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...maroon);
  doc.text('Estimasi Biaya per Peserta', rightEndX, cursorY + 6.5, { align: 'right' });

  doc.setFontSize(14);
  doc.setTextColor(...deepMaroon);
  doc.text(formatRupiah(calc.finalPerPax), rightEndX, cursorY + 14.5, {
    align: 'right',
  });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...mutedText);
  doc.text(
    `Total rombongan: ${calc.totalAllPax} orang`,
    rightEndX,
    cursorY + 20.5,
    { align: 'right' }
  );

  cursorY += infoBoxH + 7;

  // Section 1: Cost Breakdown Table
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(...slateText);
  doc.text('Rincian Kebutuhan & Biaya Operasional', marginX, cursorY);
  cursorY += 2.5;

  const costRows: RowInput[] = [];
  let rowIndex = 1;
  PDF_CATEGORIES.forEach((cat) => {
    const list = state.items[cat.key] || [];
    if (list.length === 0) return;
    costRows.push([
      {
        content: cat.title,
        colSpan: 6,
        styles: {
          fillColor: [241, 245, 249],
          fontStyle: 'bold',
          textColor: [30, 41, 59],
        },
      },
    ]);
    list.forEach((item) => {
      const sub =
        (Number(item.qty) || 0) *
        (Number(item.price) || 0) *
        (Number(item.mult) || 1);
      costRows.push([
        { content: String(rowIndex++), styles: { halign: 'center' } },
        sanitizePdfText(item.name || 'Item tanpa nama'),
        { content: String(item.qty), styles: { halign: 'center' } },
        {
          content: sanitizePdfText(`${item.mult} ${item.multLabel}`),
          styles: { halign: 'center' },
        },
        { content: formatRupiah(item.price), styles: { halign: 'right' } },
        {
          content: formatRupiah(sub),
          styles: { halign: 'right', fontStyle: 'bold' },
        },
      ]);
    });
  });

  if (costRows.length === 0) {
    costRows.push([
      {
        content: 'Belum ada rincian item biaya yang dimasukkan.',
        colSpan: 6,
        styles: { halign: 'center', textColor: [100, 116, 139] },
      },
    ]);
  }

  autoTable(doc, {
    startY: cursorY,
    margin: { left: marginX, right: marginX },
    head: [['No', 'Kategori & Uraian Kebutuhan', 'Jml', 'Durasi/Kali', 'Harga Satuan', 'Subtotal']],
    body: costRows,
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 8,
      cellPadding: 2,
      lineColor: borderGray,
      lineWidth: 0.25,
      textColor: slateText,
    },
    headStyles: {
      fillColor: maroon,
      textColor: [255, 251, 242],
      fontStyle: 'bold',
    },
    columnStyles: {
      0: { cellWidth: 9 },
      1: { cellWidth: 'auto' },
      2: { cellWidth: 12 },
      3: { cellWidth: 23 },
      4: { cellWidth: 28 },
      5: { cellWidth: 30 },
    },
  });

  cursorY = getLastTableY(doc, cursorY) + 7;

  // Section 2: Routes Table (if present)
  const routesList = state.routes || [];
  if (routesList.length > 0) {
    if (cursorY > pageHeight - 45) {
      doc.addPage();
      cursorY = 16;
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(...slateText);
    doc.text(
      'Rencana Rute Keberangkatan, Kepulangan & Jalur Alternatif',
      marginX,
      cursorY
    );
    cursorY += 2.5;

    const depRoutes = routesList.filter(
      (r) => (r.direction ?? 'departure') === 'departure'
    );
    const retRoutes = routesList.filter((r) => r.direction === 'return');
    const groups = [
      { title: 'A. Rute Keberangkatan', list: depRoutes },
      { title: 'B. Rute Kembali / Pulang', list: retRoutes },
    ].filter((g) => g.list.length > 0);

    const routeRows: RowInput[] = [];
    groups.forEach((grp) => {
      routeRows.push([
        {
          content: grp.title,
          colSpan: 4,
          styles: {
            fillColor: [241, 245, 249],
            fontStyle: 'bold',
            textColor: [30, 41, 59],
          },
        },
      ]);

      const ordered = [
        ...grp.list.filter((r) => r.isPrimary),
        ...grp.list.filter((r) => !r.isPrimary),
      ];
      let altIdx = 0;
      ordered.forEach((route) => {
        const statusLabel = route.isPrimary
          ? 'Rute Utama'
          : `Alternatif ${++altIdx}`;
        const chain = formatRouteChain(route);
        const nameAndChain = [
          sanitizePdfText(route.name || '-'),
          chain ? `Jalur: ${sanitizePdfText(chain)}` : '',
        ]
          .filter(Boolean)
          .join('\n');

        const distTime = [
          sanitizePdfText(route.distanceKm || '-'),
          sanitizePdfText(route.durationText || ''),
        ]
          .filter(Boolean)
          .join('\n');

        const condNotes =
          [route.roadCondition, route.notes]
            .map((x) => sanitizePdfText(x))
            .filter(Boolean)
            .join(' - ') || '-';

        routeRows.push([
          {
            content: statusLabel,
            styles: { fontStyle: 'bold', textColor: maroon },
          },
          nameAndChain,
          { content: distTime, styles: { halign: 'center' } },
          condNotes,
        ]);
      });
    });

    autoTable(doc, {
      startY: cursorY,
      margin: { left: marginX, right: marginX },
      head: [['Status', 'Nama Rute & Alur Jalur', 'Jarak / Waktu', 'Kondisi & Catatan']],
      body: routeRows,
      theme: 'grid',
      styles: {
        font: 'helvetica',
        fontSize: 8,
        cellPadding: 2,
        lineColor: borderGray,
        lineWidth: 0.25,
        textColor: slateText,
      },
      headStyles: {
        fillColor: maroon,
        textColor: [255, 251, 242],
        fontStyle: 'bold',
      },
      columnStyles: {
        0: { cellWidth: 24 },
        1: { cellWidth: 'auto' },
        2: { cellWidth: 28 },
        3: { cellWidth: 50 },
      },
    });

    cursorY = getLastTableY(doc, cursorY) + 7;
  }

  // Section 3: Daily Itinerary Table
  const totalDays = Math.max(1, state.tripDays || 1);
  const daysWithItems = Array.from({ length: totalDays }, (_, i) => i + 1).filter(
    (d) => (state.itinerary?.[d] || []).length > 0
  );

  if (daysWithItems.length > 0) {
    if (cursorY > pageHeight - 45) {
      doc.addPage();
      cursorY = 16;
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(...slateText);
    doc.text('Rencana Perjalanan Harian (Itinerary)', marginX, cursorY);
    cursorY += 2.5;

    const itinRows: RowInput[] = [];
    daysWithItems.forEach((dayNum) => {
      const dayDate = state.tripDate
        ? formatIndoDate(addDaysToIsoDate(state.tripDate, dayNum - 1), 'full')
        : '';
      itinRows.push([
        {
          content: dayDate
            ? `Hari ${dayNum} - ${sanitizePdfText(dayDate)}`
            : `Hari ${dayNum}`,
          colSpan: 3,
          styles: {
            fillColor: [241, 245, 249],
            fontStyle: 'bold',
            textColor: [30, 41, 59],
          },
        },
      ]);

      (state.itinerary[dayNum] || []).forEach((act) => {
        itinRows.push([
          { content: act.time || '-', styles: { fontStyle: 'bold' } },
          sanitizePdfText(act.place || '-'),
          sanitizePdfText(act.note || '-'),
        ]);
      });
    });

    autoTable(doc, {
      startY: cursorY,
      margin: { left: marginX, right: marginX },
      head: [['Waktu', 'Destinasi / Kegiatan', 'Catatan']],
      body: itinRows,
      theme: 'grid',
      styles: {
        font: 'helvetica',
        fontSize: 8,
        cellPadding: 2,
        lineColor: borderGray,
        lineWidth: 0.25,
        textColor: slateText,
      },
      headStyles: {
        fillColor: maroon,
        textColor: [255, 251, 242],
        fontStyle: 'bold',
      },
      columnStyles: {
        0: { cellWidth: 18 },
        1: { cellWidth: 'auto' },
        2: { cellWidth: 55 },
      },
    });

    cursorY = getLastTableY(doc, cursorY) + 7;
  }

  // Section 4: Summary Totals & Notes + Signatures
  if (cursorY > pageHeight - 65) {
    doc.addPage();
    cursorY = 16;
  }

  const summaryStartY = cursorY;
  const notesW = contentWidth * 0.54;
  const summaryGap = 5;
  const totalsW = contentWidth - notesW - summaryGap;

  // Totals Table on Right
  autoTable(doc, {
    startY: summaryStartY,
    margin: { left: marginX + notesW + summaryGap, right: marginX },
    tableWidth: totalsW,
    body: [
      [
        'Total Biaya Operasional',
        {
          content: formatRupiah(calc.operationalTotal),
          styles: { halign: 'right', fontStyle: 'bold' },
        },
      ],
      [
        'Dana Cadangan / Tak Terduga',
        {
          content: formatRupiah(calc.contingencyTotal),
          styles: { halign: 'right', fontStyle: 'bold' },
        },
      ],
      [
        'Komisi / Kas Panitia (+ Pembulatan)',
        {
          content: formatRupiah(calc.commissionTotal),
          styles: { halign: 'right', fontStyle: 'bold' },
        },
      ],
      [
        {
          content: 'GRAND TOTAL PAKET',
          styles: { fillColor: [241, 245, 249], fontStyle: 'bold' },
        },
        {
          content: formatRupiah(calc.finalGrandTotal),
          styles: {
            halign: 'right',
            fillColor: [241, 245, 249],
            fontStyle: 'bold',
          },
        },
      ],
      [
        {
          content: 'ESTIMASI BIAYA PER PESERTA',
          styles: {
            fillColor: warmBg,
            fontStyle: 'bold',
            textColor: deepMaroon,
          },
        },
        {
          content: formatRupiah(calc.finalPerPax),
          styles: {
            halign: 'right',
            fillColor: warmBg,
            fontStyle: 'bold',
            textColor: maroon,
          },
        },
      ],
    ],
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 8,
      cellPadding: 2.2,
      lineColor: borderGray,
      lineWidth: 0.25,
      textColor: slateText,
    },
  });

  const totalsEndY = getLastTableY(doc, summaryStartY + 35);

  // Notes Box on Left (plus optional bank account & footer note)
  const notesParts: string[] = [
    sanitizePdfMultiline(
      state.tripNotes.trim() ||
        'Harga sewaktu-waktu dapat menyesuaikan apabila terjadi perubahan jumlah peserta atau tarif resmi objek wisata.'
    ),
  ];
  const hasBankInfo = Boolean(
    profile?.bankName?.trim() || profile?.bankAccountNumber?.trim()
  );
  if (hasBankInfo) {
    const bankLine = [
      profile?.bankName?.trim(),
      profile?.bankAccountNumber?.trim(),
      profile?.bankAccountHolder?.trim()
        ? `a.n. ${profile.bankAccountHolder.trim()}`
        : '',
    ]
      .filter(Boolean)
      .join(' - ');
    notesParts.push(`Rekening Pembayaran: ${sanitizePdfText(bankLine)}`);
  }
  if (profile?.footerNote?.trim()) {
    notesParts.push(sanitizePdfText(profile.footerNote.trim()));
  }

  const notesText = notesParts.join('\n\n');
  const noteLines = doc.splitTextToSize(notesText, notesW - 6);
  const notesBoxH = Math.max(24, noteLines.length * 4 + 9);

  doc.setFillColor(...softSlate);
  doc.setDrawColor(...borderGray);
  doc.setLineWidth(0.3);
  doc.roundedRect(marginX, summaryStartY, notesW, notesBoxH, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...slateText);
  doc.text('Catatan & Ketentuan Paket:', marginX + 3, summaryStartY + 5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...mutedText);
  doc.text(noteLines, marginX + 3, summaryStartY + 9.5);

  cursorY = Math.max(totalsEndY, summaryStartY + notesBoxH) + 8;

  // Signature Row
  if (cursorY > pageHeight - 32) {
    doc.addPage();
    cursorY = 18;
  }

  const sig1Center = marginX + contentWidth * 0.22;
  const sig2Center = marginX + contentWidth * 0.72;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...mutedText);
  doc.text('Disusun Oleh,', sig1Center, cursorY, { align: 'center' });
  doc.text('Mengetahui / Menyetujui,', sig2Center, cursorY, { align: 'center' });

  const sigLineY = cursorY + 14;
  if (profile?.picName?.trim()) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...slateText);
    doc.text(sanitizePdfText(profile.picName.trim()), sig1Center, sigLineY - 1.5, {
      align: 'center',
    });
  }

  doc.setDrawColor(148, 163, 184);
  doc.line(sig1Center - 26, sigLineY, sig1Center + 26, sigLineY);
  doc.line(sig2Center - 26, sigLineY, sig2Center + 26, sigLineY);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(...slateText);
  doc.text(
    sanitizePdfText(profile?.picRole?.trim() || 'Ketua Panitia / Tour Planner'),
    sig1Center,
    sigLineY + 4,
    { align: 'center' }
  );
  doc.text('Koordinator Rombongan', sig2Center, sigLineY + 4, {
    align: 'center',
  });

  cursorY = sigLineY + 12;

  // Section 5: General & Touring Roster Tables on dedicated separate page(s)
  const generalRosterList = state.generalRoster || [];
  const rosterList = state.roster || [];
  if (generalRosterList.length > 0 || rosterList.length > 0) {
    const combined = calculateCombinedRosterStats(generalRosterList, rosterList);
    doc.addPage();
    cursorY = 14;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(...maroon);
    doc.text('Lampiran Manifest Rombongan & Armada', marginX, cursorY);
    doc.text(orgName, pageWidth - marginX, cursorY, {
      align: 'right',
    });

    cursorY += 5.5;
    doc.setFontSize(13);
    doc.setTextColor(...slateText);
    doc.text(
      sanitizePdfText(state.tripTitle.trim() || 'Rencana Perjalanan Wisata Rombongan'),
      marginX,
      cursorY
    );

    cursorY += 4;
    doc.setDrawColor(...maroon);
    doc.setLineWidth(0.5);
    doc.line(marginX, cursorY, pageWidth - marginX, cursorY);
    cursorY += 7;

    if (generalRosterList.length > 0) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.setTextColor(...slateText);
      doc.text('Manifest Peserta Rombongan (Umum / Bis / Pesawat)', marginX, cursorY);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(...mutedText);
      const genSummaryText = [
        `${combined.general.participantCount} Peserta`,
        combined.general.groupCount > 0 ? `${combined.general.groupCount} Armada` : '',
      ]
        .filter(Boolean)
        .join(' | ');
      doc.text(genSummaryText, pageWidth - marginX, cursorY, { align: 'right' });
      cursorY += 3;

      autoTable(doc, {
        startY: cursorY,
        margin: { left: marginX, right: marginX },
        head: [
          [
            'No',
            'Nama Peserta',
            'Armada / Penerbangan',
            'Kursi / Kamar / Kode',
            'No. HP',
            'Keterangan',
          ],
        ],
        body: generalRosterList.map((r, index) => [
          { content: String(index + 1), styles: { halign: 'center' } },
          {
            content: sanitizePdfText(r.participantName || '-'),
            styles: { fontStyle: 'bold' },
          },
          sanitizePdfText(r.transportGroup || '-'),
          sanitizePdfText(r.seatOrRoom || '-'),
          sanitizePdfText(r.phone || '-'),
          sanitizePdfText(r.notes || '-'),
        ]),
        theme: 'grid',
        styles: {
          font: 'helvetica',
          fontSize: 8,
          cellPadding: 2,
          lineColor: borderGray,
          lineWidth: 0.25,
          textColor: slateText,
        },
        headStyles: {
          fillColor: maroon,
          textColor: [255, 251, 242],
          fontStyle: 'bold',
        },
        columnStyles: {
          0: { cellWidth: 9 },
          4: { cellWidth: 26 },
        },
      });

      cursorY = getLastTableY(doc, cursorY) + 8;
    }

    if (rosterList.length > 0) {
      if (cursorY > pageHeight - 45) {
        doc.addPage();
        cursorY = 16;
      }

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.setTextColor(...slateText);
      doc.text('Daftar Rombongan & Kendaraan Touring', marginX, cursorY);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(...mutedText);
      doc.text(
        `${combined.touring.unitCount} Kendaraan | ${combined.touring.totalPeople} Orang`,
        pageWidth - marginX,
        cursorY,
        { align: 'right' }
      );
      cursorY += 3;

      autoTable(doc, {
        startY: cursorY,
        margin: { left: marginX, right: marginX },
        head: [
          [
            'No',
            'Nama Rider / Driver',
            'Penumpang / Boncenger',
            'Jenis Kendaraan',
            'No. Plat',
            'Keterangan',
          ],
        ],
        body: rosterList.map((r, index) => [
          { content: String(index + 1), styles: { halign: 'center' } },
          {
            content: sanitizePdfText(r.riderName || '-'),
            styles: { fontStyle: 'bold' },
          },
          sanitizePdfText(r.passengerName || '-'),
          sanitizePdfText(r.vehicleType || '-'),
          {
            content: sanitizePdfText(r.plateNumber || '-'),
            styles: { halign: 'center', fontStyle: 'bold' },
          },
          sanitizePdfText(r.notes || '-'),
        ]),
        theme: 'grid',
        styles: {
          font: 'helvetica',
          fontSize: 8,
          cellPadding: 2,
          lineColor: borderGray,
          lineWidth: 0.25,
          textColor: slateText,
        },
        headStyles: {
          fillColor: maroon,
          textColor: [255, 251, 242],
          fontStyle: 'bold',
        },
        columnStyles: {
          0: { cellWidth: 9 },
          4: { cellWidth: 24 },
        },
      });
    }
  }

  // Page Footers
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setDrawColor(...borderGray);
    doc.setLineWidth(0.2);
    doc.line(marginX, pageHeight - 12, pageWidth - marginX, pageHeight - 12);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `${orgName} | Powered By TripCraft ID - Radena Digital`,
      marginX,
      pageHeight - 8
    );
    doc.text(`Halaman ${p} / ${totalPages}`, pageWidth - marginX, pageHeight - 8, {
      align: 'right',
    });
  }

  const filename = buildPdfFilename(state.tripTitle);
  doc.save(filename);
  return { filename };
}
