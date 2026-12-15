/**
 * Phase 0 Security Test Specification for TripCraft ID Archive Firestore Rules.
 * Intended for execution with @firebase/rules-unit-testing against the Firestore Emulator.
 */

export interface SecurityTestCase {
  id: number;
  name: string;
  operation: 'create' | 'update' | 'get' | 'list' | 'delete';
  path: string;
  auth: { uid: string; email_verified: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_CASES: SecurityTestCase[] = [
  {
    id: 1,
    name: 'Unauthenticated create on /trips',
    operation: 'create',
    path: 'trips/trip_unauth_01',
    auth: null,
    payload: { ownerId: 'attacker', tripTitle: 'Unauth Trip' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Unverified email create on /trips',
    operation: 'create',
    path: 'trips/trip_unverified_01',
    auth: { uid: 'user_a', email_verified: false },
    payload: { ownerId: 'user_a', tripTitle: 'Unverified' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Identity spoofing: ownerId mismatch',
    operation: 'create',
    path: 'trips/trip_spoof_01',
    auth: { uid: 'user_a', email_verified: true },
    payload: { ownerId: 'user_b', tripTitle: 'Spoofed' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Shadow field injection on /trips create',
    operation: 'create',
    path: 'trips/trip_shadow_01',
    auth: { uid: 'user_a', email_verified: true },
    payload: { ownerId: 'user_a', tripTitle: 'Test', isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Invalid document ID poisoning',
    operation: 'create',
    path: 'trips/invalid$id!with.badChars',
    auth: { uid: 'user_a', email_verified: true },
    payload: { ownerId: 'user_a', tripTitle: 'Bad ID' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Client-forged createdAt timestamp',
    operation: 'create',
    path: 'trips/trip_time_01',
    auth: { uid: 'user_a', email_verified: true },
    payload: { ownerId: 'user_a', createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Immutable ownerId modification on update',
    operation: 'update',
    path: 'trips/trip_existing_a',
    auth: { uid: 'user_a', email_verified: true },
    payload: { ownerId: 'user_b' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Immutable createdAt modification on update',
    operation: 'update',
    path: 'trips/trip_existing_a',
    auth: { uid: 'user_a', email_verified: true },
    payload: { createdAt: '2024-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Mixed archive toggle and content mutation on update',
    operation: 'update',
    path: 'trips/trip_existing_a',
    auth: { uid: 'user_a', email_verified: true },
    payload: { isArchived: true, tripTitle: 'Sneaky Title Change' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Cross-tenant read / list attempt',
    operation: 'get',
    path: 'trips/trip_existing_a',
    auth: { uid: 'user_b', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Orphaned snapshot creation without parent /trips doc',
    operation: 'create',
    path: 'trips/orphan_trip_99/snapshots/current',
    auth: { uid: 'user_a', email_verified: true },
    payload: { ownerId: 'user_a', tripNotes: 'Orphan' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Snapshot routes list exceeds max size or wrong element type',
    operation: 'create',
    path: 'trips/trip_existing_a/snapshots/current',
    auth: { uid: 'user_a', email_verified: true },
    payload: { ownerId: 'user_a', routes: ['not_a_map'] },
    expected: 'PERMISSION_DENIED',
  },
];
