import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  CostCategory,
  CostItem,
  GeneralRosterEntry,
  ItineraryActivity,
  RosterEntry,
  SavedTripRecord,
  TravelRouteOption,
  TripCalculation,
  TripPlanState,
} from '../types/trip';
import { addDaysToIsoDate, getDemoState, uid } from '../utils/tripUtils';

export const ARCHIVE_STORAGE_KEY = 'tripcraft_id_archive_v1';

// Blueprint-synchronized bounds (verbatim from firebase-blueprint.json)
export const BLUEPRINT_BOUNDS = {
  ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
  MAX_ID_LEN: 128,
  MAX_TITLE_LEN: 160,
  MAX_DEST_LEN: 160,
  MAX_DATE_LEN: 20,
  MAX_TIME_LEN: 10,
  MAX_NOTES_LEN: 5000,
  MAX_TRIP_DAYS: 60,
  MAX_TRIP_NIGHTS: 60,
  MIN_PAYING_PAX: 2,
  MAX_PAYING_PAX: 10000,
  MAX_FREE_PAX: 1000,
  MAX_ITEMS_PER_CATEGORY: 50,
  MAX_ROUTES: 20,
  MAX_ITINERARY_DAYS: 30,
  MAX_ROSTER: 100,
  MAX_GENERAL_ROSTER: 200,
} as const;

interface SanitizedItineraryDay {
  day: number;
  activities: ItineraryActivity[];
}

function clampStr(val: unknown, maxLen: number): string {
  const s = typeof val === 'string' ? val : String(val ?? '');
  return s.slice(0, maxLen);
}

function clampNum(val: unknown, min: number, max: number, fallback: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function sanitizeTripId(rawId?: string): string {
  if (
    rawId &&
    rawId.length <= BLUEPRINT_BOUNDS.MAX_ID_LEN &&
    BLUEPRINT_BOUNDS.ID_PATTERN.test(rawId)
  ) {
    return rawId;
  }
  const randomPart =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
      : Math.random().toString(36).slice(2, 12);
  return `trip_${Date.now()}_${randomPart}`;
}

function sanitizeCostItemList(list: CostItem[] | undefined): CostItem[] {
  return (list || [])
    .slice(0, BLUEPRINT_BOUNDS.MAX_ITEMS_PER_CATEGORY)
    .map((item) => ({
      id: clampStr(item.id || uid(), 64),
      name: clampStr(item.name, 160),
      qty: clampNum(item.qty, 0, 100000, 1),
      price: clampNum(item.price, 0, 1000000000, 0),
      mult: clampNum(item.mult, 1, 1000, 1),
      multLabel: clampStr(item.multLabel || 'Unit', 40),
    }));
}

function sanitizeRoutes(routes: TravelRouteOption[] | undefined): TravelRouteOption[] {
  return (routes || [])
    .slice(0, BLUEPRINT_BOUNDS.MAX_ROUTES)
    .map((r) => ({
      id: clampStr(r.id || uid(), 64),
      direction: r.direction === 'return' ? 'return' : 'departure',
      name: clampStr(r.name, 160),
      isPrimary: Boolean(r.isPrimary),
      origin: clampStr(r.origin, 160),
      destination: clampStr(r.destination, 160),
      checkpoints: (r.checkpoints || [])
        .slice(0, 20)
        .map((c) => clampStr(c, 160)),
      distanceKm: clampStr(r.distanceKm, 40),
      durationText: clampStr(r.durationText, 60),
      roadCondition: clampStr(r.roadCondition, 240),
      notes: clampStr(r.notes, 500),
    }));
}

function sanitizeItineraryDays(
  itinerary: Record<number, ItineraryActivity[]> | undefined
): SanitizedItineraryDay[] {
  const entries = Object.entries(itinerary || {})
    .map(([dayKey, acts]) => ({
      day: clampNum(Number(dayKey), 1, BLUEPRINT_BOUNDS.MAX_TRIP_DAYS, 1),
      activities: (acts || []).slice(0, 40).map((act) => ({
        id: clampStr(act.id || uid(), 64),
        time: clampStr(act.time, 10),
        place: clampStr(act.place, 200),
        note: clampStr(act.note, 400),
      })),
    }))
    .sort((a, b) => a.day - b.day)
    .slice(0, BLUEPRINT_BOUNDS.MAX_ITINERARY_DAYS);

  return entries;
}

function sanitizeRoster(roster: RosterEntry[] | undefined): RosterEntry[] {
  return (roster || [])
    .slice(0, BLUEPRINT_BOUNDS.MAX_ROSTER)
    .map((row) => ({
      id: clampStr(row.id || uid(), 64),
      riderName: clampStr(row.riderName, 120),
      passengerName: clampStr(row.passengerName, 200),
      vehicleType: clampStr(row.vehicleType, 120),
      plateNumber: clampStr(row.plateNumber, 30),
      notes: clampStr(row.notes, 300),
    }));
}

function sanitizeGeneralRoster(
  generalRoster: GeneralRosterEntry[] | undefined
): GeneralRosterEntry[] {
  return (generalRoster || [])
    .slice(0, BLUEPRINT_BOUNDS.MAX_GENERAL_ROSTER)
    .map((row) => ({
      id: clampStr(row.id || uid(), 64),
      participantName: clampStr(row.participantName, 120),
      transportGroup: clampStr(row.transportGroup, 140),
      seatOrRoom: clampStr(row.seatOrRoom, 80),
      phone: clampStr(row.phone, 40),
      notes: clampStr(row.notes, 300),
    }));
}

function buildSanitizedPayloads(
  ownerId: string,
  state: TripPlanState,
  calc: TripCalculation,
  isArchived: boolean
) {
  const sanitizedItems: Record<CostCategory, CostItem[]> = {
    transport: sanitizeCostItemList(state.items?.transport),
    accommodation: sanitizeCostItemList(state.items?.accommodation),
    tickets: sanitizeCostItemList(state.items?.tickets),
    consumption: sanitizeCostItemList(state.items?.consumption),
  };
  const sanitizedRoutes = sanitizeRoutes(state.routes);
  const sanitizedItineraryDays = sanitizeItineraryDays(state.itinerary);
  const sanitizedRoster = sanitizeRoster(state.roster);
  const sanitizedGeneralRoster = sanitizeGeneralRoster(state.generalRoster);

  const itemCount =
    sanitizedItems.transport.length +
    sanitizedItems.accommodation.length +
    sanitizedItems.tickets.length +
    sanitizedItems.consumption.length;

  const summaryFields = {
    ownerId,
    tripTitle: clampStr(state.tripTitle.trim() || 'Rencana Paket Wisata', BLUEPRINT_BOUNDS.MAX_TITLE_LEN),
    tripDestination: clampStr(state.tripDestination.trim(), BLUEPRINT_BOUNDS.MAX_DEST_LEN),
    tripDate: clampStr(state.tripDate, BLUEPRINT_BOUNDS.MAX_DATE_LEN),
    tripEndDate: clampStr(state.tripEndDate, BLUEPRINT_BOUNDS.MAX_DATE_LEN),
    departureTime: clampStr(state.departureTime ?? '', BLUEPRINT_BOUNDS.MAX_TIME_LEN),
    returnTime: clampStr(state.returnTime ?? '', BLUEPRINT_BOUNDS.MAX_TIME_LEN),
    tripDays: Math.round(clampNum(state.tripDays, 1, BLUEPRINT_BOUNDS.MAX_TRIP_DAYS, 1)),
    tripNights: Math.round(clampNum(state.tripNights, 0, BLUEPRINT_BOUNDS.MAX_TRIP_NIGHTS, 0)),
    payingPax: Math.round(clampNum(state.payingPax, BLUEPRINT_BOUNDS.MIN_PAYING_PAX, BLUEPRINT_BOUNDS.MAX_PAYING_PAX, 2)),
    freePax: Math.round(clampNum(state.freePax, 0, BLUEPRINT_BOUNDS.MAX_FREE_PAX, 0)),
    finalGrandTotal: Math.round(clampNum(calc.finalGrandTotal, 0, 100000000000, 0)),
    finalPerPax: Math.round(clampNum(calc.finalPerPax, 0, 10000000000, 0)),
    itemCount: clampNum(itemCount, 0, 300, 0),
    routeCount: clampNum(sanitizedRoutes.length, 0, 50, 0),
    rosterCount: clampNum(sanitizedRoster.length + sanitizedGeneralRoster.length, 0, 300, 0),
    isArchived: Boolean(isArchived),
  };

  const snapshotFields = {
    ownerId,
    tripNotes: clampStr(state.tripNotes, BLUEPRINT_BOUNDS.MAX_NOTES_LEN),
    commissionType: state.commissionType,
    commissionValue: clampNum(state.commissionValue, 0, 10000000000, 0),
    contingencyType: state.contingencyType,
    contingencyValue: clampNum(state.contingencyValue, 0, 10000000000, 0),
    roundingMode: state.roundingMode,
    items: sanitizedItems,
    routes: sanitizedRoutes,
    itineraryDays: sanitizedItineraryDays,
    roster: sanitizedRoster,
    generalRoster: sanitizedGeneralRoster,
  };

  return { summaryFields, snapshotFields };
}

function toMillis(ts: unknown): number {
  if (ts instanceof Timestamp) {
    return ts.toMillis();
  }
  if (typeof ts === 'number' && Number.isFinite(ts)) {
    return ts;
  }
  return Date.now();
}

export function hydrateStateFromCloud(
  summary: SavedTripRecord,
  snapshotData: Record<string, unknown>
): TripPlanState {
  const base = getDemoState();
  const itineraryRecord: Record<number, ItineraryActivity[]> = {};
  const rawDays = Array.isArray(snapshotData.itineraryDays)
    ? (snapshotData.itineraryDays as SanitizedItineraryDay[])
    : [];
  rawDays.forEach((entry) => {
    if (entry && typeof entry.day === 'number') {
      itineraryRecord[entry.day] = Array.isArray(entry.activities)
        ? entry.activities
        : [];
    }
  });

  const rawItems = (snapshotData.items as Partial<Record<CostCategory, CostItem[]>>) || {};
  const hydrated: TripPlanState = {
    ...base,
    tripTitle: summary.tripTitle,
    tripDestination: summary.tripDestination,
    tripDate: summary.tripDate,
    tripEndDate:
      summary.tripEndDate ||
      (summary.tripDate
        ? addDaysToIsoDate(summary.tripDate, Math.max(0, summary.tripDays - 1))
        : ''),
    departureTime: summary.departureTime || '06:00',
    returnTime: summary.returnTime || '',
    tripDays: summary.tripDays,
    tripNights: summary.tripNights,
    payingPax: summary.payingPax,
    freePax: summary.freePax,
    tripNotes: typeof snapshotData.tripNotes === 'string' ? snapshotData.tripNotes : '',
    commissionType:
      (snapshotData.commissionType as TripPlanState['commissionType']) || 'percent',
    commissionValue: Number(snapshotData.commissionValue ?? 10),
    contingencyType:
      (snapshotData.contingencyType as TripPlanState['contingencyType']) || 'percent',
    contingencyValue: Number(snapshotData.contingencyValue ?? 5),
    roundingMode:
      (snapshotData.roundingMode as TripPlanState['roundingMode']) || '1000',
    items: {
      transport: rawItems.transport ?? [],
      accommodation: rawItems.accommodation ?? [],
      tickets: rawItems.tickets ?? [],
      consumption: rawItems.consumption ?? [],
    },
    routes: Array.isArray(snapshotData.routes)
      ? (snapshotData.routes as TravelRouteOption[]).map((r) => ({
          ...r,
          direction: r.direction === 'return' ? 'return' : 'departure',
        }))
      : [],
    itinerary:
      Object.keys(itineraryRecord).length > 0 ? itineraryRecord : { 1: [] },
    roster: Array.isArray(snapshotData.roster)
      ? (snapshotData.roster as RosterEntry[])
      : [],
    generalRoster: Array.isArray(snapshotData.generalRoster)
      ? (snapshotData.generalRoster as GeneralRosterEntry[])
      : [],
  };

  return hydrated;
}

// =========================================================
// CLOUD FIRESTORE OPERATIONS (Authenticated Verified Users)
// =========================================================

export async function listCloudTrips(uidVal: string): Promise<SavedTripRecord[]> {
  const path = 'trips';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uidVal),
      limit(50)
    );
    const snap = await getDocs(q);
    const rows: SavedTripRecord[] = snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        tripTitle: String(d.tripTitle || 'Tanpa Judul'),
        tripDestination: String(d.tripDestination || ''),
        tripDate: String(d.tripDate || ''),
        tripEndDate: String(d.tripEndDate || ''),
        departureTime: String(d.departureTime || ''),
        returnTime: String(d.returnTime || ''),
        tripDays: Number(d.tripDays || 1),
        tripNights: Number(d.tripNights || 0),
        payingPax: Number(d.payingPax || 2),
        freePax: Number(d.freePax || 0),
        finalGrandTotal: Number(d.finalGrandTotal || 0),
        finalPerPax: Number(d.finalPerPax || 0),
        itemCount: Number(d.itemCount || 0),
        routeCount: Number(d.routeCount || 0),
        rosterCount: Number(d.rosterCount || 0),
        isArchived: Boolean(d.isArchived),
        source: 'cloud',
        createdAtMs: toMillis(d.createdAt),
        updatedAtMs: toMillis(d.updatedAt),
      };
    });

    rows.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
    return rows;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function loadCloudTripState(
  record: SavedTripRecord
): Promise<TripPlanState> {
  const snapshotPath = `trips/${record.id}/snapshots/current`;
  try {
    const snap = await getDoc(doc(db, 'trips', record.id, 'snapshots', 'current'));
    if (!snap.exists()) {
      throw new Error('Detail paket tidak ditemukan di database.');
    }
    return hydrateStateFromCloud(record, snap.data() as Record<string, unknown>);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, snapshotPath);
  }
}

export async function saveCloudTrip(
  ownerId: string,
  state: TripPlanState,
  calc: TripCalculation,
  options?: { existingTripId?: string; isArchived?: boolean }
): Promise<SavedTripRecord> {
  const isUpdate = Boolean(
    options?.existingTripId &&
      BLUEPRINT_BOUNDS.ID_PATTERN.test(options.existingTripId)
  );
  const tripId = isUpdate
    ? (options!.existingTripId as string)
    : sanitizeTripId();
  const isArchived = Boolean(options?.isArchived);
  const { summaryFields, snapshotFields } = buildSanitizedPayloads(
    ownerId,
    state,
    calc,
    isArchived
  );

  const summaryRef = doc(db, 'trips', tripId);
  const snapshotRef = doc(db, 'trips', tripId, 'snapshots', 'current');
  const batch = writeBatch(db);
  const nowMs = Date.now();

  try {
    if (isUpdate) {
      const {
        ownerId: _omitOwner,
        isArchived: _omitArch,
        ...editableSummaryFields
      } = summaryFields;
      const { ownerId: _omitSnapOwner, ...editableSnapshotFields } =
        snapshotFields;

      batch.update(summaryRef, {
        ...editableSummaryFields,
        updatedAt: serverTimestamp(),
      });
      batch.update(snapshotRef, {
        ...editableSnapshotFields,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(summaryRef, {
        ...summaryFields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(snapshotRef, {
        ...snapshotFields,
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();

    return {
      id: tripId,
      tripTitle: summaryFields.tripTitle,
      tripDestination: summaryFields.tripDestination,
      tripDate: summaryFields.tripDate,
      tripEndDate: summaryFields.tripEndDate,
      departureTime: summaryFields.departureTime,
      returnTime: summaryFields.returnTime,
      tripDays: summaryFields.tripDays,
      tripNights: summaryFields.tripNights,
      payingPax: summaryFields.payingPax,
      freePax: summaryFields.freePax,
      finalGrandTotal: summaryFields.finalGrandTotal,
      finalPerPax: summaryFields.finalPerPax,
      itemCount: summaryFields.itemCount,
      routeCount: summaryFields.routeCount,
      rosterCount: summaryFields.rosterCount,
      isArchived,
      source: 'cloud',
      createdAtMs: nowMs,
      updatedAtMs: nowMs,
    };
  } catch (error) {
    handleFirestoreError(
      error,
      isUpdate ? OperationType.UPDATE : OperationType.CREATE,
      `trips/${tripId}`
    );
  }
}

export async function toggleCloudTripArchive(
  tripId: string,
  nextArchived: boolean
): Promise<void> {
  const path = `trips/${tripId}`;
  try {
    await updateDoc(doc(db, 'trips', tripId), {
      isArchived: nextArchived,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCloudTrip(tripId: string): Promise<void> {
  const path = `trips/${tripId}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'trips', tripId, 'snapshots', 'current'));
    batch.delete(doc(db, 'trips', tripId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// =========================================================
// LOCAL STORAGE ARCHIVE FALLBACK (Guest / Offline-Ready)
// =========================================================

export function listLocalTrips(): SavedTripRecord[] {
  try {
    const raw = localStorage.getItem(ARCHIVE_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SavedTripRecord[];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((item) => ({ ...item, source: 'local' as const }))
      .sort((a, b) => b.updatedAtMs - a.updatedAtMs);
  } catch {
    return [];
  }
}

function writeLocalTrips(list: SavedTripRecord[]): void {
  try {
    localStorage.setItem(ARCHIVE_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // ignore storage quota errors
  }
}

export function saveLocalTrip(
  state: TripPlanState,
  calc: TripCalculation,
  options?: { existingTripId?: string; isArchived?: boolean }
): SavedTripRecord[] {
  const list = listLocalTrips();
  const now = Date.now();
  const existingIdx = options?.existingTripId
    ? list.findIndex((t) => t.id === options.existingTripId)
    : -1;

  const { summaryFields } = buildSanitizedPayloads(
    'local',
    state,
    calc,
    options?.isArchived ??
      (existingIdx >= 0 ? list[existingIdx].isArchived : false)
  );

  const clonedSnapshot: TripPlanState = JSON.parse(JSON.stringify(state));
  const record: SavedTripRecord = {
    id: existingIdx >= 0 ? list[existingIdx].id : sanitizeTripId(),
    tripTitle: summaryFields.tripTitle,
    tripDestination: summaryFields.tripDestination,
    tripDate: summaryFields.tripDate,
    tripEndDate: summaryFields.tripEndDate,
    departureTime: summaryFields.departureTime,
    returnTime: summaryFields.returnTime,
    tripDays: summaryFields.tripDays,
    tripNights: summaryFields.tripNights,
    payingPax: summaryFields.payingPax,
    freePax: summaryFields.freePax,
    finalGrandTotal: summaryFields.finalGrandTotal,
    finalPerPax: summaryFields.finalPerPax,
    itemCount: summaryFields.itemCount,
    routeCount: summaryFields.routeCount,
    rosterCount: summaryFields.rosterCount,
    isArchived:
      existingIdx >= 0
        ? list[existingIdx].isArchived
        : Boolean(options?.isArchived),
    source: 'local',
    createdAtMs: existingIdx >= 0 ? list[existingIdx].createdAtMs : now,
    updatedAtMs: now,
    snapshot: clonedSnapshot,
  };

  const next =
    existingIdx >= 0
      ? list.map((item, i) => (i === existingIdx ? record : item))
      : [record, ...list];

  next.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
  writeLocalTrips(next);
  return next;
}

export function toggleLocalTripArchive(
  tripId: string,
  nextArchived: boolean
): SavedTripRecord[] {
  const now = Date.now();
  const next = listLocalTrips()
    .map((item) =>
      item.id === tripId
        ? { ...item, isArchived: nextArchived, updatedAtMs: now }
        : item
    )
    .sort((a, b) => b.updatedAtMs - a.updatedAtMs);
  writeLocalTrips(next);
  return next;
}

export function deleteLocalTrip(tripId: string): SavedTripRecord[] {
  const next = listLocalTrips().filter((item) => item.id !== tripId);
  writeLocalTrips(next);
  return next;
}

export function clearLocalTrips(): void {
  try {
    localStorage.removeItem(ARCHIVE_STORAGE_KEY);
  } catch {
    // ignore
  }
}
