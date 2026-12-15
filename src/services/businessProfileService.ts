import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { BusinessProfile } from '../types/trip';

export const BUSINESS_PROFILE_STORAGE_KEY = 'tripcraft_id_business_profile_v1';

// Blueprint-synchronized max lengths (verbatim from firebase-blueprint.json)
export const PROFILE_BOUNDS = {
  MAX_BUSINESS_NAME: 120,
  MAX_TAGLINE: 160,
  MAX_PIC_NAME: 120,
  MAX_PIC_ROLE: 120,
  MAX_PHONE: 40,
  MAX_EMAIL: 120,
  MAX_WEBSITE: 160,
  MAX_ADDRESS: 300,
  MAX_BANK_NAME: 80,
  MAX_BANK_ACCOUNT: 60,
  MAX_BANK_HOLDER: 120,
  MAX_FOOTER_NOTE: 300,
} as const;

export function getDefaultBusinessProfile(): BusinessProfile {
  return {
    businessName: 'TripCraft ID - RDA Tour Planner',
    tagline: 'Tour Planner & Jasa Wisata Rombongan',
    picName: '',
    picRole: 'Ketua Panitia / Tour Planner',
    phone: '',
    email: '',
    website: '',
    address: '',
    bankName: '',
    bankAccountNumber: '',
    bankAccountHolder: '',
    footerNote: '',
    logoDataUrl: '',
  };
}

function clamp(val: unknown, max: number): string {
  const s = typeof val === 'string' ? val : String(val ?? '');
  return s.slice(0, max);
}

export function sanitizeBusinessProfile(
  raw?: Partial<BusinessProfile> | null
): BusinessProfile {
  const def = getDefaultBusinessProfile();
  return {
    businessName: clamp(raw?.businessName ?? def.businessName, PROFILE_BOUNDS.MAX_BUSINESS_NAME),
    tagline: clamp(raw?.tagline ?? def.tagline, PROFILE_BOUNDS.MAX_TAGLINE),
    picName: clamp(raw?.picName ?? def.picName, PROFILE_BOUNDS.MAX_PIC_NAME),
    picRole: clamp(raw?.picRole ?? def.picRole, PROFILE_BOUNDS.MAX_PIC_ROLE),
    phone: clamp(raw?.phone ?? def.phone, PROFILE_BOUNDS.MAX_PHONE),
    email: clamp(raw?.email ?? def.email, PROFILE_BOUNDS.MAX_EMAIL),
    website: clamp(raw?.website ?? def.website, PROFILE_BOUNDS.MAX_WEBSITE),
    address: clamp(raw?.address ?? def.address, PROFILE_BOUNDS.MAX_ADDRESS),
    bankName: clamp(raw?.bankName ?? def.bankName, PROFILE_BOUNDS.MAX_BANK_NAME),
    bankAccountNumber: clamp(
      raw?.bankAccountNumber ?? def.bankAccountNumber,
      PROFILE_BOUNDS.MAX_BANK_ACCOUNT
    ),
    bankAccountHolder: clamp(
      raw?.bankAccountHolder ?? def.bankAccountHolder,
      PROFILE_BOUNDS.MAX_BANK_HOLDER
    ),
    footerNote: clamp(raw?.footerNote ?? def.footerNote, PROFILE_BOUNDS.MAX_FOOTER_NOTE),
    logoDataUrl:
      typeof raw?.logoDataUrl === 'string' && raw.logoDataUrl.startsWith('data:image/')
        ? raw.logoDataUrl
        : '',
  };
}

export function loadLocalBusinessProfile(): BusinessProfile {
  try {
    const saved = localStorage.getItem(BUSINESS_PROFILE_STORAGE_KEY);
    if (!saved) return getDefaultBusinessProfile();
    return sanitizeBusinessProfile(JSON.parse(saved) as Partial<BusinessProfile>);
  } catch {
    return getDefaultBusinessProfile();
  }
}

export function saveLocalBusinessProfile(
  profile: BusinessProfile
): BusinessProfile {
  const clean = sanitizeBusinessProfile(profile);
  try {
    localStorage.setItem(BUSINESS_PROFILE_STORAGE_KEY, JSON.stringify(clean));
  } catch {
    // ignore storage quota errors
  }
  return clean;
}

export async function loadCloudBusinessProfile(
  userId: string
): Promise<BusinessProfile | null> {
  const path = `businessProfiles/${userId}`;
  try {
    const snap = await getDoc(doc(db, 'businessProfiles', userId));
    if (!snap.exists()) return null;
    const data = snap.data() as Partial<BusinessProfile>;
    const localLogo = loadLocalBusinessProfile().logoDataUrl || '';
    return sanitizeBusinessProfile({
      ...data,
      logoDataUrl: localLogo,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveCloudBusinessProfile(
  userId: string,
  profile: BusinessProfile
): Promise<BusinessProfile> {
  const clean = sanitizeBusinessProfile(profile);
  const path = `businessProfiles/${userId}`;
  // Never store base64 image blobs in Firestore
  const { logoDataUrl: _omitLogo, ...cloudFields } = clean;
  try {
    await setDoc(doc(db, 'businessProfiles', userId), {
      ownerId: userId,
      ...cloudFields,
      updatedAt: serverTimestamp(),
    });
    saveLocalBusinessProfile(clean);
    return clean;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
