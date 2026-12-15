export type CostCategory = 'transport' | 'accommodation' | 'tickets' | 'consumption';

export type NavTab = 'info' | 'budget' | 'roster' | 'commission' | 'summary' | 'archive' | 'settings';

export type ArchiveFilter = 'all' | 'active' | 'archived';

export type BudgetCategoryFilter = 'all' | CostCategory;

export type CommissionType = 'percent' | 'per_pax' | 'fixed_total';
export type ContingencyType = 'percent' | 'fixed_total';
export type RoundingMode = 'none' | '1000' | '5000' | '10000';

export interface CostItem {
  id: string;
  name: string;
  qty: number;
  price: number;
  mult: number;
  multLabel: string;
}

export interface ItineraryActivity {
  id: string;
  time: string;
  place: string;
  note: string;
}

export interface RosterEntry {
  id: string;
  riderName: string;
  passengerName: string;
  vehicleType: string;
  plateNumber: string;
  notes: string;
}

export interface GeneralRosterEntry {
  id: string;
  participantName: string;
  transportGroup: string;
  seatOrRoom: string;
  phone: string;
  notes: string;
}

export type RouteDirection = 'departure' | 'return';

export interface TravelRouteOption {
  id: string;
  direction?: RouteDirection;
  name: string;
  isPrimary: boolean;
  origin: string;
  destination: string;
  checkpoints: string[];
  distanceKm: string;
  durationText: string;
  roadCondition: string;
  notes: string;
}

export type InfoSubTab = 'details' | 'route' | 'itinerary';

export interface TripPlanState {
  tripTitle: string;
  tripDestination: string;
  tripDate: string;
  tripEndDate: string;
  departureTime?: string;
  returnTime?: string;
  tripDays: number;
  tripNights: number;
  payingPax: number;
  freePax: number;
  tripNotes: string;
  commissionType: CommissionType;
  commissionValue: number;
  contingencyType: ContingencyType;
  contingencyValue: number;
  roundingMode: RoundingMode;
  items: Record<CostCategory, CostItem[]>;
  routes: TravelRouteOption[];
  itinerary: Record<number, ItineraryActivity[]>;
  roster: RosterEntry[];
  generalRoster?: GeneralRosterEntry[];
}

export interface TripCalculation {
  transportTotal: number;
  accommodationTotal: number;
  ticketsTotal: number;
  consumptionTotal: number;
  operationalTotal: number;
  contingencyTotal: number;
  commissionBaseTotal: number;
  roundingSurplus: number;
  commissionTotal: number;
  rawGrandTotal: number;
  finalGrandTotal: number;
  finalPerPax: number;
  payingPax: number;
  freePax: number;
  totalAllPax: number;
  percentages: {
    transport: number;
    accommodation: number;
    tickets: number;
    consumption: number;
    commissionAndReserve: number;
  };
}

export interface QuickPreset {
  name: string;
  qty: number;
  price: number;
  mult: number;
  multLabel: string;
}

export interface SavedTripRecord {
  id: string;
  tripTitle: string;
  tripDestination: string;
  tripDate: string;
  tripEndDate: string;
  departureTime: string;
  returnTime: string;
  tripDays: number;
  tripNights: number;
  payingPax: number;
  freePax: number;
  finalGrandTotal: number;
  finalPerPax: number;
  itemCount: number;
  routeCount: number;
  rosterCount: number;
  isArchived: boolean;
  source: 'cloud' | 'local';
  createdAtMs: number;
  updatedAtMs: number;
  snapshot?: TripPlanState;
}

export interface BusinessProfile {
  businessName: string;
  tagline: string;
  picName: string;
  picRole: string;
  phone: string;
  email: string;
  website: string;
  address: string;
  bankName: string;
  bankAccountNumber: string;
  bankAccountHolder: string;
  footerNote: string;
  logoDataUrl?: string;
}

