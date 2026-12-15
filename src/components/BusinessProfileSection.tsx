import React, { useEffect, useRef, useState } from 'react';
import {
  Building2,
  Cloud,
  CreditCard,
  Download,
  HardDrive,
  ImagePlus,
  Loader2,
  LogIn,
  Mail,
  MapPin,
  Phone,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  UserCheck,
  Globe,
} from 'lucide-react';
import { User } from 'firebase/auth';
import { BusinessProfile } from '../types/trip';
import {
  getDefaultBusinessProfile,
  PROFILE_BOUNDS,
} from '../services/businessProfileService';
import tripcraftLogoUrl from '../assets/images/tripcraft_brand_logo_1797313580881.jpg';

interface BusinessProfileSectionProps {
  profile: BusinessProfile;
  user: User | null;
  authReady: boolean;
  isBusy: boolean;
  onSignInGoogle: () => void;
  onSaveProfile: (nextProfile: BusinessProfile) => void;
  onBackToEditor: () => void;
  onShowToast: (message: string) => void;
}

async function resizeSrcToDataUrl(src: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const maxSize = 220;
      let width = img.width;
      let height = img.height;
      if (width > maxSize || height > maxSize) {
        if (width >= height) {
          height = Math.round((height * maxSize) / width);
          width = maxSize;
        } else {
          width = Math.round((width * maxSize) / height);
          height = maxSize;
        }
      }
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, width);
      canvas.height = Math.max(1, height);
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas context unavailable'));
        return;
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    img.src = src;
  });
}

async function createVerifiedImageBlob(
  src: string
): Promise<{ blob: Blob; ext: 'jpg' | 'png' }> {
  try {
    const res = await fetch(src, { credentials: 'same-origin' });
    if (res.ok) {
      const buf = await res.arrayBuffer();
      const bytes = new Uint8Array(buf);
      const isJpeg =
        bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
      const isPng =
        bytes.length >= 8 &&
        bytes[0] === 0x89 &&
        bytes[1] === 0x50 &&
        bytes[2] === 0x4e &&
        bytes[3] === 0x47;
      if (isJpeg) {
        return { blob: new Blob([buf], { type: 'image/jpeg' }), ext: 'jpg' };
      }
      if (isPng) {
        return { blob: new Blob([buf], { type: 'image/png' }), ext: 'png' };
      }
    }
  } catch {
    // Fall back to canvas export from loaded <img>
  }

  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const size = Math.max(img.naturalWidth || 1024, img.naturalHeight || 1024, 1024);
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas context unavailable'));
        return;
      }
      ctx.fillStyle = '#FAF6EE';
      ctx.fillRect(0, 0, size, size);
      ctx.drawImage(img, 0, 0, size, size);
      canvas.toBlob((blob) => {
        if (blob && blob.size > 0) {
          resolve({ blob, ext: 'png' });
        } else {
          reject(new Error('Gagal membuat file gambar.'));
        }
      }, 'image/png');
    };
    img.onerror = () => reject(new Error('Gagal memuat gambar logo.'));
    img.src = src;
  });
}

async function resizeImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      void resizeSrcToDataUrl(String(reader.result || ''))
        .then(resolve)
        .catch(reject);
    };
    reader.onerror = () => reject(new Error('Gagal memuat file.'));
    reader.readAsDataURL(file);
  });
}

export const BusinessProfileSection: React.FC<BusinessProfileSectionProps> = ({
  profile,
  user,
  authReady,
  isBusy,
  onSignInGoogle,
  onSaveProfile,
  onBackToEditor,
  onShowToast,
}) => {
  const [draft, setDraft] = useState<BusinessProfile>(profile);
  const [downloadingLogo, setDownloadingLogo] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setDraft(profile);
  }, [profile]);

  const updateField = <K extends keyof BusinessProfile>(
    key: K,
    value: BusinessProfile[K]
  ) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onShowToast('Pilih file gambar (PNG, JPG, atau WebP).');
      return;
    }
    try {
      const dataUrl = await resizeImageToDataUrl(file);
      updateField('logoDataUrl', dataUrl);
      onShowToast('Logo berhasil dimuat! Klik Simpan Profil Usaha untuk menerapkan.');
    } catch {
      onShowToast('Gagal memproses gambar logo.');
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleUseBuiltInLogo = async () => {
    try {
      const dataUrl = await resizeSrcToDataUrl(tripcraftLogoUrl);
      updateField('logoDataUrl', dataUrl);
      onShowToast('Logo TripCraft ID (1:1) diterapkan! Klik Simpan Profil Usaha untuk menyimpan.');
    } catch {
      onShowToast('Gagal memuat logo bawaan.');
    }
  };

  const handleDownloadBuiltInLogo = async () => {
    if (downloadingLogo) return;
    setDownloadingLogo(true);
    try {
      const { blob, ext } = await createVerifiedImageBlob(tripcraftLogoUrl);
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = `logo-tripcraft-id-1x1.${ext}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(() => URL.revokeObjectURL(blobUrl), 10000);
      onShowToast(`Logo TripCraft ID 1:1 (.${ext}) berhasil diunduh.`);
    } catch {
      onShowToast('Gagal mengunduh logo. Silakan coba lagi.');
    } finally {
      setDownloadingLogo(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveProfile(draft);
  };

  const handleResetDefault = () => {
    const def = getDefaultBusinessProfile();
    setDraft(def);
    onSaveProfile(def);
  };

  const contactPreviewParts = [
    draft.phone.trim(),
    draft.email.trim(),
    draft.website.trim(),
  ].filter(Boolean);

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Header & Sync Card */}
      <section className="bg-[#FFFDF8] dark:bg-[#24060D] border border-amber-200/80 dark:border-amber-500/25 rounded-2xl p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-5 border-b border-amber-200/70 dark:border-amber-500/20">
          <div>
            <div className="flex items-center gap-2.5 text-[#7A1326] dark:text-amber-400 mb-1">
              <Building2 className="w-5 h-5 shrink-0" aria-hidden="true" />
              <h2 className="text-lg sm:text-xl font-extrabold tracking-tight text-[#6E1223] dark:text-amber-50">
                Pengaturan Profil Usaha
              </h2>
            </div>
            <p className="text-sm text-stone-600 dark:text-amber-100/75">
              Atur identitas biro perjalanan, kontak, rekening pembayaran, dan nama penanggung jawab untuk ditampilkan otomatis pada Laporan PDF dan ringkasan WhatsApp.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onBackToEditor}
              className="inline-flex items-center justify-center px-3.5 py-2 min-h-[44px] rounded-xl text-xs sm:text-sm font-semibold border border-stone-300 dark:border-amber-500/30 text-stone-700 dark:text-amber-100 hover:bg-stone-100 dark:hover:bg-[#330812] transition-colors cursor-pointer whitespace-nowrap"
            >
              Kembali ke Editor
            </button>
            <button
              type="submit"
              disabled={isBusy}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl text-sm font-semibold bg-gradient-to-r from-[#7A1326] to-[#5B0D1B] hover:from-[#8D172D] hover:to-[#6E1223] dark:from-amber-500 dark:to-yellow-500 dark:hover:from-amber-400 dark:hover:to-yellow-400 text-amber-50 dark:text-[#28060D] border border-amber-400/40 disabled:opacity-60 transition-all cursor-pointer whitespace-nowrap"
            >
              {isBusy ? (
                <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
              ) : (
                <Save className="w-4 h-4 shrink-0" aria-hidden="true" />
              )}
              <span>Simpan Profil Usaha</span>
            </button>
          </div>
        </div>

        {/* Sync Status Strip */}
        <div className="mt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          {!authReady ? (
            <div className="flex items-center gap-2 text-xs sm:text-sm text-stone-500 dark:text-amber-100/70">
              <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
              <span>Memeriksa status akun...</span>
            </div>
          ) : user ? (
            <div className="flex items-center gap-2 text-xs sm:text-sm text-emerald-800 dark:text-emerald-300 font-semibold">
              <Cloud className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                Profil usaha tersinkron ke Cloud ({user.displayName || user.email}) · Logo tersimpan di perangkat ini
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-xs sm:text-sm text-stone-600 dark:text-amber-100/80">
              <HardDrive className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" aria-hidden="true" />
              <span>
                Tersimpan di perangkat lokal. Masuk dengan Google agar data profil usaha tersinkron lintas perangkat.
              </span>
            </div>
          )}

          {authReady && !user && (
            <button
              type="button"
              onClick={onSignInGoogle}
              className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[44px] rounded-xl text-xs sm:text-sm font-semibold bg-white dark:bg-[#330812] text-[#6E1223] dark:text-amber-200 border border-amber-300 dark:border-amber-500/40 hover:bg-amber-50 dark:hover:bg-[#440B18] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <LogIn className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Masuk dengan Google</span>
            </button>
          )}
        </div>
      </section>

      {/* Main Form Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-6">
          {/* Card 1: Identitas & Logo */}
          <section className="bg-[#FFFDF8] dark:bg-[#24060D] border border-amber-200/80 dark:border-amber-500/25 rounded-2xl p-5 sm:p-6 shadow-sm space-y-4">
            <h3 className="text-base font-bold text-[#6E1223] dark:text-amber-50">
              Identitas &amp; Logo Usaha
            </h3>

            {/* Logo Uploader */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 rounded-xl bg-amber-50/70 dark:bg-[#190409]/70 border border-amber-200/80 dark:border-amber-500/20">
              <div className="w-20 h-20 rounded-xl bg-white dark:bg-[#2E0811] border border-amber-300/80 dark:border-amber-500/30 flex items-center justify-center overflow-hidden shrink-0">
                {draft.logoDataUrl ? (
                  <img
                    src={draft.logoDataUrl}
                    alt="Logo usaha"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain p-1.5"
                  />
                ) : (
                  <Building2
                    className="w-8 h-8 text-[#7A1326]/50 dark:text-amber-400/50"
                    aria-hidden="true"
                  />
                )}
              </div>

              <div className="flex-1 min-w-0 space-y-2">
                <div>
                  <p className="text-sm font-bold text-stone-900 dark:text-amber-50">
                    Logo Usaha (Opsional)
                  </p>
                  <p className="text-xs text-stone-600 dark:text-amber-100/70">
                    Ditampilkan pada kop Laporan PDF. Format PNG/JPG, otomatis disesuaikan ukurannya.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={(e) => void handleLogoUpload(e)}
                    className="hidden"
                    id="business-logo-input"
                  />
                  <label
                    htmlFor="business-logo-input"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-semibold bg-[#7A1326] hover:bg-[#8D172D] dark:bg-amber-500 dark:hover:bg-amber-400 text-amber-50 dark:text-[#28060D] transition-colors cursor-pointer"
                  >
                    <ImagePlus className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{draft.logoDataUrl ? 'Ganti Logo' : 'Unggah Logo'}</span>
                  </label>

                  <button
                    type="button"
                    onClick={() => void handleUseBuiltInLogo()}
                    className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl text-xs font-semibold border border-amber-400/70 dark:border-amber-500/40 bg-white dark:bg-[#2E0811] text-[#6E1223] dark:text-amber-200 hover:bg-amber-100/70 dark:hover:bg-[#3E0C17] transition-colors cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                    <span>Gunakan Logo TripCraft ID</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleDownloadBuiltInLogo()}
                    disabled={downloadingLogo}
                    className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl text-xs font-medium border border-stone-300 dark:border-amber-500/30 text-stone-700 dark:text-amber-100 hover:bg-stone-100 dark:hover:bg-[#330812] disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    {downloadingLogo ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" aria-hidden="true" />
                    ) : (
                      <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    )}
                    <span>Unduh Logo 1:1 (Medsos)</span>
                  </button>

                  {draft.logoDataUrl && (
                    <button
                      type="button"
                      onClick={() => updateField('logoDataUrl', '')}
                      className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl text-xs font-medium border border-stone-300 dark:border-amber-500/30 text-stone-700 dark:text-amber-100 hover:text-rose-700 dark:hover:text-rose-300 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Hapus Logo</span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label
                  htmlFor="profile-business-name"
                  className="block text-xs sm:text-sm font-semibold text-stone-700 dark:text-amber-100 mb-1.5"
                >
                  Nama Usaha / Travel / Komunitas
                </label>
                <input
                  id="profile-business-name"
                  type="text"
                  maxLength={PROFILE_BOUNDS.MAX_BUSINESS_NAME}
                  value={draft.businessName}
                  onChange={(e) => updateField('businessName', e.target.value)}
                  placeholder="Contoh: RDA Tour & Travel Nusantara"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl text-sm bg-white dark:bg-[#190409] border border-stone-300 dark:border-amber-500/30 text-stone-900 dark:text-amber-50 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="profile-tagline"
                  className="block text-xs sm:text-sm font-semibold text-stone-700 dark:text-amber-100 mb-1.5"
                >
                  Slogan / Keterangan Layanan
                </label>
                <input
                  id="profile-tagline"
                  type="text"
                  maxLength={PROFILE_BOUNDS.MAX_TAGLINE}
                  value={draft.tagline}
                  onChange={(e) => updateField('tagline', e.target.value)}
                  placeholder="Contoh: Spesialis Gathering, Study Tour & Touring Rombongan"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl text-sm bg-white dark:bg-[#190409] border border-stone-300 dark:border-amber-500/30 text-stone-900 dark:text-amber-50 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
            </div>
          </section>

          {/* Card 2: Penanggung Jawab & Kontak */}
          <section className="bg-[#FFFDF8] dark:bg-[#24060D] border border-amber-200/80 dark:border-amber-500/25 rounded-2xl p-5 sm:p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-2 text-[#7A1326] dark:text-amber-400">
              <UserCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
              <h3 className="text-base font-bold text-[#6E1223] dark:text-amber-50">
                Penanggung Jawab &amp; Kontak Usaha
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="profile-pic-name"
                  className="block text-xs sm:text-sm font-semibold text-stone-700 dark:text-amber-100 mb-1.5"
                >
                  Nama Pimpinan / Tour Planner
                </label>
                <input
                  id="profile-pic-name"
                  type="text"
                  maxLength={PROFILE_BOUNDS.MAX_PIC_NAME}
                  value={draft.picName}
                  onChange={(e) => updateField('picName', e.target.value)}
                  placeholder="Nama penanda tangan pada PDF"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl text-sm bg-white dark:bg-[#190409] border border-stone-300 dark:border-amber-500/30 text-stone-900 dark:text-amber-50 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label
                  htmlFor="profile-pic-role"
                  className="block text-xs sm:text-sm font-semibold text-stone-700 dark:text-amber-100 mb-1.5"
                >
                  Jabatan pada Tanda Tangan
                </label>
                <input
                  id="profile-pic-role"
                  type="text"
                  maxLength={PROFILE_BOUNDS.MAX_PIC_ROLE}
                  value={draft.picRole}
                  onChange={(e) => updateField('picRole', e.target.value)}
                  placeholder="Ketua Panitia / Tour Planner"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl text-sm bg-white dark:bg-[#190409] border border-stone-300 dark:border-amber-500/30 text-stone-900 dark:text-amber-50 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label
                  htmlFor="profile-phone"
                  className="block text-xs sm:text-sm font-semibold text-stone-700 dark:text-amber-100 mb-1.5"
                >
                  No. WhatsApp / Telepon
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-stone-400 dark:text-amber-300/60 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                  <input
                    id="profile-phone"
                    type="text"
                    maxLength={PROFILE_BOUNDS.MAX_PHONE}
                    value={draft.phone}
                    onChange={(e) => updateField('phone', e.target.value)}
                    placeholder="0812-3456-7890"
                    className="w-full min-h-[44px] pl-10 pr-3.5 py-2 rounded-xl text-sm bg-white dark:bg-[#190409] border border-stone-300 dark:border-amber-500/30 text-stone-900 dark:text-amber-50 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="profile-email"
                  className="block text-xs sm:text-sm font-semibold text-stone-700 dark:text-amber-100 mb-1.5"
                >
                  Email Usaha
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-stone-400 dark:text-amber-300/60 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                  <input
                    id="profile-email"
                    type="email"
                    maxLength={PROFILE_BOUNDS.MAX_EMAIL}
                    value={draft.email}
                    onChange={(e) => updateField('email', e.target.value)}
                    placeholder="halo@rdatour.id"
                    className="w-full min-h-[44px] pl-10 pr-3.5 py-2 rounded-xl text-sm bg-white dark:bg-[#190409] border border-stone-300 dark:border-amber-500/30 text-stone-900 dark:text-amber-50 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="profile-website"
                  className="block text-xs sm:text-sm font-semibold text-stone-700 dark:text-amber-100 mb-1.5"
                >
                  Website / Instagram / Media Sosial
                </label>
                <div className="relative">
                  <Globe className="w-4 h-4 text-stone-400 dark:text-amber-300/60 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                  <input
                    id="profile-website"
                    type="text"
                    maxLength={PROFILE_BOUNDS.MAX_WEBSITE}
                    value={draft.website}
                    onChange={(e) => updateField('website', e.target.value)}
                    placeholder="www.rdatour.id / @rdatourplanner"
                    className="w-full min-h-[44px] pl-10 pr-3.5 py-2 rounded-xl text-sm bg-white dark:bg-[#190409] border border-stone-300 dark:border-amber-500/30 text-stone-900 dark:text-amber-50 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="profile-address"
                  className="block text-xs sm:text-sm font-semibold text-stone-700 dark:text-amber-100 mb-1.5"
                >
                  Alamat Kantor / Sekretariat
                </label>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-stone-400 dark:text-amber-300/60 absolute left-3.5 top-3.5 pointer-events-none" aria-hidden="true" />
                  <textarea
                    id="profile-address"
                    rows={2}
                    maxLength={PROFILE_BOUNDS.MAX_ADDRESS}
                    value={draft.address}
                    onChange={(e) => updateField('address', e.target.value)}
                    placeholder="Jl. Merdeka No. 10, Bandung, Jawa Barat"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl text-sm bg-white dark:bg-[#190409] border border-stone-300 dark:border-amber-500/30 text-stone-900 dark:text-amber-50 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* Card 3: Rekening Pembayaran & Catatan Kaki */}
          <section className="bg-[#FFFDF8] dark:bg-[#24060D] border border-amber-200/80 dark:border-amber-500/25 rounded-2xl p-5 sm:p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-2 text-[#7A1326] dark:text-amber-400">
              <CreditCard className="w-4 h-4 shrink-0" aria-hidden="true" />
              <h3 className="text-base font-bold text-[#6E1223] dark:text-amber-50">
                Rekening Pembayaran &amp; Catatan Laporan
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label
                  htmlFor="profile-bank-name"
                  className="block text-xs sm:text-sm font-semibold text-stone-700 dark:text-amber-100 mb-1.5"
                >
                  Nama Bank
                </label>
                <input
                  id="profile-bank-name"
                  type="text"
                  maxLength={PROFILE_BOUNDS.MAX_BANK_NAME}
                  value={draft.bankName}
                  onChange={(e) => updateField('bankName', e.target.value)}
                  placeholder="BCA / Mandiri / BRI"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl text-sm bg-white dark:bg-[#190409] border border-stone-300 dark:border-amber-500/30 text-stone-900 dark:text-amber-50 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label
                  htmlFor="profile-bank-number"
                  className="block text-xs sm:text-sm font-semibold text-stone-700 dark:text-amber-100 mb-1.5"
                >
                  Nomor Rekening
                </label>
                <input
                  id="profile-bank-number"
                  type="text"
                  maxLength={PROFILE_BOUNDS.MAX_BANK_ACCOUNT}
                  value={draft.bankAccountNumber}
                  onChange={(e) => updateField('bankAccountNumber', e.target.value)}
                  placeholder="1234567890"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl text-sm font-mono bg-white dark:bg-[#190409] border border-stone-300 dark:border-amber-500/30 text-stone-900 dark:text-amber-50 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label
                  htmlFor="profile-bank-holder"
                  className="block text-xs sm:text-sm font-semibold text-stone-700 dark:text-amber-100 mb-1.5"
                >
                  Atas Nama
                </label>
                <input
                  id="profile-bank-holder"
                  type="text"
                  maxLength={PROFILE_BOUNDS.MAX_BANK_HOLDER}
                  value={draft.bankAccountHolder}
                  onChange={(e) => updateField('bankAccountHolder', e.target.value)}
                  placeholder="Nama pemilik rekening"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl text-sm bg-white dark:bg-[#190409] border border-stone-300 dark:border-amber-500/30 text-stone-900 dark:text-amber-50 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div className="sm:col-span-3">
                <label
                  htmlFor="profile-footer-note"
                  className="block text-xs sm:text-sm font-semibold text-stone-700 dark:text-amber-100 mb-1.5"
                >
                  Catatan Kaki Laporan PDF (Opsional)
                </label>
                <input
                  id="profile-footer-note"
                  type="text"
                  maxLength={PROFILE_BOUNDS.MAX_FOOTER_NOTE}
                  value={draft.footerNote}
                  onChange={(e) => updateField('footerNote', e.target.value)}
                  placeholder="Contoh: Pembayaran DP 30% paling lambat H-7 sebelum keberangkatan."
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl text-sm bg-white dark:bg-[#190409] border border-stone-300 dark:border-amber-500/30 text-stone-900 dark:text-amber-50 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-amber-200/70 dark:border-amber-500/20">
              <button
                type="button"
                onClick={handleResetDefault}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[44px] rounded-xl text-xs sm:text-sm font-medium border border-stone-300 dark:border-amber-500/30 text-stone-600 dark:text-amber-100 hover:text-rose-700 dark:hover:text-rose-300 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Reset ke Default</span>
              </button>

              <button
                type="submit"
                disabled={isBusy}
                className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl text-sm font-semibold bg-gradient-to-r from-[#7A1326] to-[#5B0D1B] hover:from-[#8D172D] hover:to-[#6E1223] dark:from-amber-500 dark:to-yellow-500 dark:hover:from-amber-400 dark:hover:to-yellow-400 text-amber-50 dark:text-[#28060D] border border-amber-400/40 disabled:opacity-60 transition-all cursor-pointer"
              >
                {isBusy ? (
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                ) : (
                  <Save className="w-4 h-4 shrink-0" aria-hidden="true" />
                )}
                <span>Simpan Profil Usaha</span>
              </button>
            </div>
          </section>
        </div>

        {/* Right Preview Card */}
        <aside className="lg:col-span-4 lg:sticky lg:top-20 space-y-4">
          <div className="bg-[#FFFDF8] dark:bg-[#24060D] border border-amber-200/80 dark:border-amber-500/25 rounded-2xl p-5 shadow-sm space-y-4">
            <h3 className="text-sm font-bold text-[#6E1223] dark:text-amber-50">
              Pratinjau Kop Laporan PDF
            </h3>

            <div className="p-4 rounded-xl bg-white text-slate-900 border border-stone-200 shadow-xs space-y-3">
              <div className="flex items-start gap-3 border-b-2 border-[#7A1326] pb-3">
                {draft.logoDataUrl && (
                  <img
                    src={draft.logoDataUrl}
                    alt="Preview logo"
                    referrerPolicy="no-referrer"
                    className="w-11 h-11 object-contain shrink-0 rounded"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-extrabold text-[#7A1326] leading-tight">
                    {draft.businessName.trim() || 'TripCraft ID - RDA Tour Planner'}
                  </p>
                  {draft.tagline.trim() && (
                    <p className="text-[11px] text-slate-600 mt-0.5">
                      {draft.tagline.trim()}
                    </p>
                  )}
                  {contactPreviewParts.length > 0 && (
                    <p className="text-[10px] text-slate-500 mt-1 break-words">
                      {contactPreviewParts.join(' · ')}
                    </p>
                  )}
                  {draft.address.trim() && (
                    <p className="text-[10px] text-slate-500 mt-0.5">
                      {draft.address.trim()}
                    </p>
                  )}
                </div>
              </div>

              {(draft.bankName.trim() || draft.bankAccountNumber.trim()) && (
                <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-[11px]">
                  <p className="font-bold text-[#7A1326] mb-0.5">
                    Rekening Pembayaran:
                  </p>
                  <p className="font-semibold text-slate-800">
                    {[draft.bankName.trim(), draft.bankAccountNumber.trim()]
                      .filter(Boolean)
                      .join(' — ')}
                  </p>
                  {draft.bankAccountHolder.trim() && (
                    <p className="text-slate-600">
                      a.n. {draft.bankAccountHolder.trim()}
                    </p>
                  )}
                </div>
              )}

              <div className="pt-2 text-center border-t border-slate-200 text-[11px] text-slate-600">
                <p className="text-[10px] text-slate-400 mb-3">Disusun Oleh,</p>
                <p className="font-bold text-slate-800">
                  {draft.picName.trim() || '(Nama Penanggung Jawab)'}
                </p>
                <p className="text-[10px] text-slate-500">
                  {draft.picRole.trim() || 'Ketua Panitia / Tour Planner'}
                </p>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </form>
  );
};
