import { ChangeEvent, useEffect, useRef, useState } from 'react';
import { LOCAL_MASTER_CATALOG } from '../data/seedData';
import { searchMasterGas } from '../services/gasApi';
import { compressImageFile } from '../services/storage';
import {
  DispositionSlug,
  MD_OPTIONS,
  MasterProduct,
  ReturItem,
  SUPPLIER_OPTIONS,
  StatusLabel,
  UnitType,
  formatRupiah,
  getMdCategory,
  slugToDispositionLabel,
} from '../types/retur';
import { BarcodeScannerModal } from './BarcodeScannerModal';
import { ResilientImage } from './ResilientImage';

interface FormInputReturViewProps {
  onBack: () => void;
  onSubmitItem: (item: Omit<ReturItem, 'id' | 'timestamp'>, targetStatus: StatusLabel) => Promise<void>;
  webAppUrl: string;
  autoOpenScanner?: boolean;
  onScannerHandled?: () => void;
  onShowToast: (message: string) => void;
}

const MAX_PHOTOS = 5;

export function FormInputReturView({
  onBack,
  onSubmitItem,
  webAppUrl,
  autoOpenScanner = false,
  onScannerHandled,
  onShowToast,
}: FormInputReturViewProps) {
  const [sku, setSku] = useState('');
  const [barcode, setBarcode] = useState('');
  const [nama, setNama] = useState('');
  const [qty, setQty] = useState<string>('1');
  const [satuan, setSatuan] = useState<UnitType>('Pcs');
  const [harga, setHarga] = useState<string>('0');
  const [hargaBeli, setHargaBeli] = useState<string>('0');
  const [supplier, setSupplier] = useState<string>(SUPPLIER_OPTIONS[0]);
  const [customSupplier, setCustomSupplier] = useState<string>('');
  const [md, setMd] = useState<string>('Rina');
  const [photos, setPhotos] = useState<string[]>([]);
  const [keterangan, setKeterangan] = useState('');
  const [disposition, setDisposition] = useState<DispositionSlug>('cuci-gudang');
  const [catatan, setCatatan] = useState('');

  const [scannerOpen, setScannerOpen] = useState(false);
  const [submittingStatus, setSubmittingStatus] = useState<StatusLabel | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  // Live MasterBarang autocomplete state
  const [lookupTerm, setLookupTerm] = useState('');
  const [suggestions, setSuggestions] = useState<MasterProduct[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const autocompleteBoxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (autoOpenScanner) {
      setScannerOpen(true);
      onScannerHandled?.();
    }
  }, [autoOpenScanner, onScannerHandled]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        autocompleteBoxRef.current &&
        !autocompleteBoxRef.current.contains(e.target as Node)
      ) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const q = lookupTerm.trim();
    if (q.length < 2) {
      setSuggestions([]);
      setLoadingSuggestions(false);
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setLoadingSuggestions(true);
      if (webAppUrl) {
        try {
          const items = await searchMasterGas(webAppUrl, q, 10);
          if (!cancelled) {
            setSuggestions(items);
            setLoadingSuggestions(false);
          }
          return;
        } catch {
          // Fall back to local catalog
        }
      }
      const lower = q.toLowerCase();
      const localMatches = LOCAL_MASTER_CATALOG.filter(
        (p) =>
          p.sku.toLowerCase().includes(lower) ||
          p.barcode.toLowerCase().includes(lower) ||
          p.nama.toLowerCase().includes(lower)
      );
      if (!cancelled) {
        setSuggestions(localMatches);
        setLoadingSuggestions(false);
      }
    }, 280);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [lookupTerm, webAppUrl]);

  const applyMasterProduct = (product: MasterProduct) => {
    setSku(product.sku || product.barcode);
    setBarcode(product.barcode || product.sku);
    setNama(product.nama);
    if (product.harga > 0) setHarga(String(product.harga));
    if (product.hargaBeli > 0) setHargaBeli(String(product.hargaBeli));
    if (product.defaultUnit) setSatuan(product.defaultUnit);
    if (product.defaultSupplier) setSupplier(product.defaultSupplier);
    if (product.defaultMd) setMd(product.defaultMd);
    if (product.imageLink && photos.length === 0) {
      setPhotos([product.imageLink]);
    }
    setShowSuggestions(false);
    setValidationError(null);
    onShowToast(`Produk ${product.sku || product.barcode} dimuat`);
  };

  const handlePhotoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const remaining = MAX_PHOTOS - photos.length;
    if (remaining <= 0) {
      onShowToast('Maksimal 5 foto kerusakan');
      return;
    }

    setUploadingPhoto(true);
    try {
      const selected = Array.from(files).slice(0, remaining);
      const compressed = await Promise.all(selected.map((f) => compressImageFile(f)));
      setPhotos((prev) => [...prev, ...compressed].slice(0, MAX_PHOTOS));
      onShowToast(`${compressed.length} foto ditambahkan`);
    } catch {
      onShowToast('Gagal memproses file foto');
    } finally {
      setUploadingPhoto(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const removePhoto = (index: number) => {
    setPhotos((prev) => prev.filter((_, i) => i !== index));
  };

  const parsedQty = Math.max(0, Number(qty) || 0);
  const parsedHarga = Math.max(0, Number(harga) || 0);
  const parsedHargaBeli = Math.max(0, Number(hargaBeli) || 0);
  const totalNilaiJual = parsedQty * parsedHarga;
  const totalNilaiBeli = parsedQty * parsedHargaBeli;

  const handleSave = async (targetStatus: StatusLabel) => {
    const finalSupplier = supplier === '__custom__' ? customSupplier.trim() : supplier;
    if (!nama.trim()) {
      setValidationError('Nama Produk wajib diisi sebelum menyimpan.');
      return;
    }
    if (parsedQty <= 0) {
      setValidationError('Qty produk retur minimal 1.');
      return;
    }
    if (!finalSupplier) {
      setValidationError('Nama Supplier wajib diisi.');
      return;
    }

    setValidationError(null);
    setSubmittingStatus(targetStatus);
    try {
      await onSubmitItem(
        {
          sku: sku.trim() || barcode.trim() || `SKU-${Date.now().toString().slice(-6)}`,
          barcode: barcode.trim() || sku.trim(),
          nama: nama.trim(),
          qty: parsedQty,
          satuan,
          harga: parsedHarga,
          hargaBeli: parsedHargaBeli,
          totalNilaiJual,
          totalNilaiBeli,
          supplier: finalSupplier,
          md,
          mdCategory: getMdCategory(md),
          usulan: slugToDispositionLabel(disposition),
          keterangan:
            keterangan.trim() || 'Dokumentasi kerusakan produk gudang menunggu verifikasi.',
          status: targetStatus,
          catatan: catatan.trim(),
          fotoLinks: photos,
          createdBy: 'Andra (Staff Gudang)',
        },
        targetStatus
      );
    } finally {
      setSubmittingStatus(null);
    }
  };

  return (
    <div className="flex flex-col flex-1">
      {/* Contextual Header */}
      <header className="sticky top-0 z-20 bg-light-surface-container-lowest border-b border-light-outline-variant px-lg py-md">
        <div className="flex items-center gap-sm">
          <button
            type="button"
            onClick={onBack}
            aria-label="Kembali ke Dashboard"
            className="inline-flex items-center justify-center w-[44px] h-[44px] rounded-md bg-light-surface-container-low text-light-on-surface shrink-0 hover:bg-light-surface-container active:scale-[0.96] transition-transform duration-100 ease-out"
          >
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
              arrow_back
            </span>
          </button>
          <div className="min-w-0">
            <h1 className="font-headline text-headline-lg-mobile text-light-on-surface truncate">
              Input Produk Retur
            </h1>
            <p className="font-body text-body-sm text-light-on-surface-variant truncate">
              Dokumentasi barang rusak &amp; usulan disposisi
            </p>
          </div>
        </div>
      </header>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSave('Menunggu MD');
        }}
        className="flex-1 px-lg pt-lg pb-[108px] lg:pb-2xl flex flex-col gap-lg"
      >
        {validationError && (
          <div
            role="alert"
            className="rounded-md bg-disposal-bg border border-disposal-accent/40 text-disposal-text px-md py-sm flex items-center gap-sm"
          >
            <span className="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">
              error
            </span>
            <span className="font-body text-body-sm">{validationError}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-lg items-start">
          {/* Left Column on Desktop */}
          <div className="lg:col-span-7 flex flex-col gap-lg">
            {/* Section 1: Detail Produk */}
            <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-lg flex flex-col gap-md">
              <div className="flex items-center justify-between gap-sm">
                <div className="flex items-center gap-sm">
                  <span
                    className="material-symbols-outlined text-[20px] text-light-primary"
                    aria-hidden="true"
                  >
                    qr_code_2
                  </span>
                  <h2 className="font-title text-title-md text-light-on-surface">
                    Detail Produk
                  </h2>
                </div>
                {webAppUrl && (
                  <span className="font-label text-label-sm text-light-primary">
                    MasterBarang Aktif
                  </span>
                )}
              </div>

              {/* Barcode / SKU + Scan Button + MasterBarang Autocomplete */}
              <div className="flex flex-col gap-xs relative" ref={autocompleteBoxRef}>
                <label
                  htmlFor="skuInput"
                  className="font-label text-label-lg text-light-on-surface"
                >
                  Barcode / SKU
                </label>
                <div className="flex items-center gap-sm">
                  <input
                    id="skuInput"
                    type="text"
                    value={barcode || sku}
                    onChange={(e) => {
                      const v = e.target.value;
                      setBarcode(v);
                      setSku(v);
                      setLookupTerm(v);
                      setShowSuggestions(true);
                    }}
                    onFocus={() => {
                      if ((barcode || sku).trim().length >= 2) {
                        setLookupTerm(barcode || sku);
                        setShowSuggestions(true);
                      }
                    }}
                    placeholder="Scan atau ketik SKU / Barcode..."
                    className="flex-1 min-h-[44px] px-md py-sm rounded-md bg-light-surface-container-lowest border border-light-outline-variant font-mono text-mono-md text-light-on-surface tabular-nums placeholder:text-light-outline focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
                  />
                  <button
                    type="button"
                    aria-label="Scan Barcode"
                    onClick={() => setScannerOpen(true)}
                    className="inline-flex items-center justify-center gap-xs min-h-[44px] px-md rounded-md bg-light-primary-container text-light-on-primary-container font-label text-label-lg shrink-0 hover:brightness-95 active:scale-[0.97] transition-transform duration-100 ease-out"
                  >
                    <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                      qr_code_scanner
                    </span>
                    <span>Scan</span>
                  </button>
                </div>

                {sku && barcode && sku !== barcode && (
                  <p className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                    SKU: {sku} · Barcode: {barcode}
                  </p>
                )}

                {showSuggestions && (loadingSuggestions || suggestions.length > 0) && (
                  <div className="mt-xs rounded-md border border-light-outline-variant bg-light-surface-container-lowest shadow-lg max-h-[240px] overflow-y-auto divide-y divide-light-surface-container">
                    {loadingSuggestions ? (
                      <div className="px-md py-sm font-body text-body-sm text-light-on-surface-variant">
                        Mencari di sheet MasterBarang...
                      </div>
                    ) : (
                      suggestions.map((prod) => (
                        <button
                          key={`${prod.sku}-${prod.barcode}`}
                          type="button"
                          onClick={() => applyMasterProduct(prod)}
                          className="w-full text-left px-md py-sm hover:bg-light-surface-container-low flex items-center justify-between gap-sm"
                        >
                          <div className="min-w-0">
                            <p className="font-title text-title-sm text-light-on-surface truncate">
                              {prod.nama}
                            </p>
                            <p className="font-mono text-mono-sm text-light-on-surface-variant truncate">
                              {[prod.sku, prod.barcode].filter(Boolean).join(' · ')}
                            </p>
                          </div>
                          {prod.harga > 0 && (
                            <span className="font-mono text-mono-sm text-light-primary tabular-nums shrink-0">
                              {formatRupiah(prod.harga)}
                            </span>
                          )}
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>

              {/* Nama Produk */}
              <label className="flex flex-col gap-xs">
                <span className="font-label text-label-lg text-light-on-surface">
                  Nama Produk
                </span>
                <input
                  type="text"
                  value={nama}
                  onChange={(e) => {
                    setNama(e.target.value);
                    setLookupTerm(e.target.value);
                    setShowSuggestions(e.target.value.trim().length >= 2);
                  }}
                  placeholder="Contoh: Susu UHT Full Cream 1L"
                  className="w-full min-h-[44px] px-md py-sm rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-body-md text-light-on-surface placeholder:text-light-outline focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
                />
              </label>

              {/* Qty & Satuan */}
              <div className="grid grid-cols-2 gap-md">
                <label className="flex flex-col gap-xs">
                  <span className="font-label text-label-lg text-light-on-surface">Qty</span>
                  <input
                    type="number"
                    inputMode="numeric"
                    min="1"
                    value={qty}
                    onChange={(e) => setQty(e.target.value)}
                    placeholder="0"
                    className="w-full min-h-[44px] px-md py-sm rounded-md bg-light-surface-container-lowest border border-light-outline-variant font-mono text-mono-md text-light-on-surface tabular-nums focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-xs">
                  <span className="font-label text-label-lg text-light-on-surface">
                    Satuan
                  </span>
                  <select
                    value={satuan}
                    onChange={(e) => setSatuan(e.target.value as UnitType)}
                    className="w-full min-h-[44px] px-md py-sm rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-body-md text-light-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
                  >
                    <option value="Pcs">Pcs</option>
                    <option value="Box">Box</option>
                    <option value="Kg">Kg</option>
                  </select>
                </label>
              </div>

              {/* Harga Satuan & Harga Beli (Synced with Sheet Columns H-K) */}
              <div className="grid grid-cols-2 gap-md">
                <label className="flex flex-col gap-xs">
                  <span className="font-label text-label-lg text-light-on-surface">
                    Harga Jual (Rp)
                  </span>
                  <input
                    type="number"
                    inputMode="numeric"
                    min="0"
                    value={harga}
                    onChange={(e) => setHarga(e.target.value)}
                    placeholder="0"
                    className="w-full min-h-[44px] px-md py-sm rounded-md bg-light-surface-container-lowest border border-light-outline-variant font-mono text-mono-md text-light-on-surface tabular-nums focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-xs">
                  <span className="font-label text-label-lg text-light-on-surface">
                    Harga Beli (Rp)
                  </span>
                  <input
                    type="number"
                    inputMode="numeric"
                    min="0"
                    value={hargaBeli}
                    onChange={(e) => setHargaBeli(e.target.value)}
                    placeholder="Isi manual..."
                    className="w-full min-h-[44px] px-md py-sm rounded-md bg-light-surface-container-lowest border border-light-outline-variant font-mono text-mono-md text-light-on-surface tabular-nums focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
                  />
                </label>
              </div>

              {(totalNilaiJual > 0 || totalNilaiBeli > 0) && (
                <div className="rounded-[8px] bg-light-surface-container-low px-md py-sm flex flex-wrap items-center justify-between gap-sm">
                  <div className="flex flex-col">
                    <span className="font-label text-label-sm text-light-on-surface-variant">
                      Total Nilai Jual
                    </span>
                    <span className="font-mono text-mono-md text-light-primary tabular-nums">
                      {formatRupiah(totalNilaiJual)}
                    </span>
                  </div>
                  <div className="flex flex-col text-right">
                    <span className="font-label text-label-sm text-light-on-surface-variant">
                      Total Nilai Beli
                    </span>
                    <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                      {formatRupiah(totalNilaiBeli)}
                    </span>
                  </div>
                </div>
              )}
            </section>

            {/* Section 2: Supplier & MD */}
            <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-lg flex flex-col gap-md">
              <div className="flex items-center gap-sm">
                <span
                  className="material-symbols-outlined text-[20px] text-light-primary"
                  aria-hidden="true"
                >
                  local_shipping
                </span>
                <h2 className="font-title text-title-md text-light-on-surface">
                  Supplier &amp; MD
                </h2>
              </div>

              <label className="flex flex-col gap-xs">
                <span className="font-label text-label-lg text-light-on-surface">
                  Nama Supplier
                </span>
                <select
                  value={supplier}
                  onChange={(e) => setSupplier(e.target.value)}
                  className="w-full min-h-[44px] px-md py-sm rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-body-md text-light-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
                >
                  {SUPPLIER_OPTIONS.map((sup) => (
                    <option key={sup} value={sup}>
                      {sup}
                    </option>
                  ))}
                  <option value="__custom__">+ Supplier Lainnya (Ketik Manual)</option>
                </select>
              </label>

              {supplier === '__custom__' && (
                <label className="flex flex-col gap-xs">
                  <span className="font-label text-label-sm text-light-on-surface-variant">
                    Tulis Nama Supplier
                  </span>
                  <input
                    type="text"
                    value={customSupplier}
                    onChange={(e) => setCustomSupplier(e.target.value)}
                    placeholder="Contoh: PT Distribusi Nusantara"
                    className="w-full min-h-[44px] px-md py-sm rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-body-md text-light-on-surface placeholder:text-light-outline focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
                  />
                </label>
              )}

              <label className="flex flex-col gap-xs">
                <span className="font-label text-label-lg text-light-on-surface">
                  Merchandiser (MD)
                </span>
                <select
                  value={md}
                  onChange={(e) => setMd(e.target.value)}
                  className="w-full min-h-[44px] px-md py-sm rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-body-md text-light-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
                >
                  {MD_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>
            </section>

            {/* Section 4: Keterangan Kerusakan */}
            <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-lg flex flex-col gap-md">
              <div className="flex items-center gap-sm">
                <span
                  className="material-symbols-outlined text-[20px] text-light-primary"
                  aria-hidden="true"
                >
                  description
                </span>
                <h2 className="font-title text-title-md text-light-on-surface">
                  Keterangan Kerusakan
                </h2>
              </div>

              <label className="flex flex-col gap-xs">
                <span className="sr-only">Deskripsi Keterangan Kerusakan</span>
                <textarea
                  rows={3}
                  value={keterangan}
                  onChange={(e) => setKeterangan(e.target.value)}
                  placeholder="Jelaskan kondisi barang: misal kemasan penyok, segel terbuka, kadaluarsa, pecah, atau berjamur..."
                  className="w-full px-md py-sm rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-body-md text-light-on-surface placeholder:text-light-outline focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
                />
              </label>
            </section>
          </div>

          {/* Right Column on Desktop */}
          <div className="lg:col-span-5 flex flex-col gap-lg">
            {/* Section 3: Lampiran Foto Kerusakan */}
            <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-lg flex flex-col gap-md">
              <div className="flex items-center justify-between gap-sm">
                <div className="flex items-center gap-sm">
                  <span
                    className="material-symbols-outlined text-[20px] text-light-primary"
                    aria-hidden="true"
                  >
                    photo_camera
                  </span>
                  <h2 className="font-title text-title-md text-light-on-surface">
                    Foto Kerusakan
                  </h2>
                </div>
                <span className="font-label text-label-sm text-light-on-surface-variant tabular-nums">
                  {photos.length} / {MAX_PHOTOS} foto
                </span>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handlePhotoUpload}
                className="hidden"
              />

              <button
                type="button"
                disabled={photos.length >= MAX_PHOTOS || uploadingPhoto}
                onClick={() => fileInputRef.current?.click()}
                className="w-full min-h-[84px] px-lg py-md rounded-md border-2 border-dashed border-light-outline-variant bg-light-surface-container-low hover:border-light-primary disabled:opacity-50 flex flex-col items-center justify-center gap-xs text-center active:scale-[0.99] transition-all duration-100 ease-out"
              >
                <span
                  className="material-symbols-outlined text-[28px] text-light-primary"
                  aria-hidden="true"
                >
                  add_a_photo
                </span>
                <span className="font-label text-label-lg text-light-primary">
                  {uploadingPhoto
                    ? 'Memproses foto...'
                    : 'Ambil Foto atau Pilih Galeri'}
                </span>
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  Bisa lampirkan lebih dari satu foto kondisi produk
                </span>
              </button>

              {photos.length > 0 && (
                <div className="grid grid-cols-3 gap-sm">
                  {photos.map((photoSrc, idx) => (
                    <div
                      key={`${photoSrc.slice(0, 40)}-${idx}`}
                      className="relative aspect-square rounded-[8px] overflow-hidden border border-light-outline-variant bg-light-surface-container-low"
                    >
                      <ResilientImage
                        src={photoSrc}
                        alt={`Foto kerusakan ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        aria-label={`Hapus foto ${idx + 1}`}
                        onClick={() => removePhoto(idx)}
                        className="absolute top-xs right-xs w-7 h-7 rounded-full bg-light-on-surface/80 text-light-surface-container-lowest flex items-center justify-center hover:bg-light-error transition-colors"
                      >
                        <span
                          className="material-symbols-outlined text-[16px]"
                          aria-hidden="true"
                        >
                          close
                        </span>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Section 5: Usulan Penanganan (Action Plan) */}
            <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-lg flex flex-col gap-md">
              <div className="flex items-center gap-sm">
                <span
                  className="material-symbols-outlined text-[20px] text-light-primary"
                  aria-hidden="true"
                >
                  fact_check
                </span>
                <h2 className="font-title text-title-md text-light-on-surface">
                  Usulan Penanganan
                </h2>
              </div>

              <div
                className="flex flex-col gap-sm"
                role="radiogroup"
                aria-label="Pilih Usulan Penanganan"
              >
                {/* Option 1: Cuci Gudang */}
                <label
                  className={`cursor-pointer rounded-md p-md flex items-center gap-md transition-colors ${
                    disposition === 'cuci-gudang'
                      ? 'border-2 border-clearance-accent bg-clearance-bg'
                      : 'border border-light-outline-variant bg-light-surface-container-lowest hover:border-clearance-accent/60'
                  }`}
                >
                  <input
                    type="radio"
                    name="disposition"
                    value="cuci-gudang"
                    checked={disposition === 'cuci-gudang'}
                    onChange={() => setDisposition('cuci-gudang')}
                    className="accent-clearance-accent w-4 h-4 shrink-0"
                  />
                  <div className="flex-1 min-w-0 flex flex-col gap-xs">
                    <div className="flex items-center justify-between gap-sm">
                      <span
                        className={`font-title text-title-sm ${
                          disposition === 'cuci-gudang'
                            ? 'text-clearance-text'
                            : 'text-light-on-surface'
                        }`}
                      >
                        Cuci Gudang
                      </span>
                      <span
                        className="material-symbols-outlined text-[18px] text-clearance-text"
                        aria-hidden="true"
                      >
                        sell
                      </span>
                    </div>
                    <p
                      className={`font-body text-body-sm ${
                        disposition === 'cuci-gudang'
                          ? 'text-clearance-text'
                          : 'text-light-on-surface-variant'
                      }`}
                    >
                      Jual diskon clearance di area promo toko.
                    </p>
                  </div>
                </label>

                {/* Option 2: Kilo */}
                <label
                  className={`cursor-pointer rounded-md p-md flex items-center gap-md transition-colors ${
                    disposition === 'kilo'
                      ? 'border-2 border-bulk-accent bg-bulk-bg'
                      : 'border border-light-outline-variant bg-light-surface-container-lowest hover:border-bulk-accent/60'
                  }`}
                >
                  <input
                    type="radio"
                    name="disposition"
                    value="kilo"
                    checked={disposition === 'kilo'}
                    onChange={() => setDisposition('kilo')}
                    className="accent-bulk-accent w-4 h-4 shrink-0"
                  />
                  <div className="flex-1 min-w-0 flex flex-col gap-xs">
                    <div className="flex items-center justify-between gap-sm">
                      <span
                        className={`font-title text-title-sm ${
                          disposition === 'kilo'
                            ? 'text-bulk-text'
                            : 'text-light-on-surface'
                        }`}
                      >
                        Kilo
                      </span>
                      <span
                        className="material-symbols-outlined text-[18px] text-bulk-text"
                        aria-hidden="true"
                      >
                        scale
                      </span>
                    </div>
                    <p
                      className={`font-body text-body-sm ${
                        disposition === 'kilo'
                          ? 'text-bulk-text'
                          : 'text-light-on-surface-variant'
                      }`}
                    >
                      Jual curah atau sortir berdasarkan berat (Kg).
                    </p>
                  </div>
                </label>

                {/* Option 3: Pemusnahan */}
                <label
                  className={`cursor-pointer rounded-md p-md flex items-center gap-md transition-colors ${
                    disposition === 'pemusnahan'
                      ? 'border-2 border-disposal-accent bg-disposal-bg'
                      : 'border border-light-outline-variant bg-light-surface-container-lowest hover:border-disposal-accent/60'
                  }`}
                >
                  <input
                    type="radio"
                    name="disposition"
                    value="pemusnahan"
                    checked={disposition === 'pemusnahan'}
                    onChange={() => setDisposition('pemusnahan')}
                    className="accent-disposal-accent w-4 h-4 shrink-0"
                  />
                  <div className="flex-1 min-w-0 flex flex-col gap-xs">
                    <div className="flex items-center justify-between gap-sm">
                      <span
                        className={`font-title text-title-sm ${
                          disposition === 'pemusnahan'
                            ? 'text-disposal-text'
                            : 'text-light-on-surface'
                        }`}
                      >
                        Pemusnahan
                      </span>
                      <span
                        className="material-symbols-outlined text-[18px] text-disposal-text"
                        aria-hidden="true"
                      >
                        delete_forever
                      </span>
                    </div>
                    <p
                      className={`font-body text-body-sm ${
                        disposition === 'pemusnahan'
                          ? 'text-disposal-text'
                          : 'text-light-on-surface-variant'
                      }`}
                    >
                      Barang rusak berat, pecah, atau tidak layak jual.
                    </p>
                  </div>
                </label>
              </div>

              <label className="flex flex-col gap-xs pt-xs">
                <span className="font-label text-label-lg text-light-on-surface">
                  Catatan Tambahan (Opsional)
                </span>
                <input
                  type="text"
                  value={catatan}
                  onChange={(e) => setCatatan(e.target.value)}
                  placeholder="Contoh: Usulan diskon 30% di rak depan kasir"
                  className="w-full min-h-[44px] px-md py-sm rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-body-md text-light-on-surface placeholder:text-light-outline focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
                />
              </label>

              {/* Desktop inline action buttons */}
              <div className="hidden lg:grid grid-cols-2 gap-sm pt-sm border-t border-light-surface-container">
                <button
                  type="button"
                  disabled={submittingStatus !== null}
                  onClick={() => handleSave('Draft')}
                  className="inline-flex items-center justify-center min-h-[48px] px-md py-sm rounded-md bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant font-label text-label-lg hover:bg-light-surface-container-low disabled:opacity-60 active:scale-[0.98] transition-transform duration-100 ease-out"
                >
                  {submittingStatus === 'Draft' ? 'Menyimpan...' : 'Simpan Draft'}
                </button>

                <button
                  type="submit"
                  disabled={submittingStatus !== null}
                  className="inline-flex items-center justify-center min-h-[48px] px-md py-sm rounded-md bg-light-primary text-light-on-primary font-label text-label-lg shadow-sm hover:opacity-95 disabled:opacity-60 active:scale-[0.98] transition-transform duration-100 ease-out"
                >
                  {submittingStatus === 'Menunggu MD'
                    ? 'Mengirim...'
                    : 'Ajukan Persetujuan'}
                </button>
              </div>
            </section>
          </div>
        </div>
      </form>

      {/* Mobile Sticky Bottom Action Bar matching Form_Input_Produk_Retur.html */}
      <footer className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-light-surface-container-lowest border-t border-light-outline-variant pb-safe">
        <div className="max-w-md mx-auto px-lg py-md grid grid-cols-2 gap-sm">
          <button
            type="button"
            disabled={submittingStatus !== null}
            onClick={() => handleSave('Draft')}
            className="inline-flex items-center justify-center min-h-[48px] px-md py-sm rounded-md bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant font-label text-label-lg hover:bg-light-surface-container-low disabled:opacity-60 active:scale-[0.98] transition-transform duration-100 ease-out"
          >
            {submittingStatus === 'Draft' ? 'Menyimpan...' : 'Simpan Draft'}
          </button>

          <button
            type="button"
            disabled={submittingStatus !== null}
            onClick={() => handleSave('Menunggu MD')}
            className="inline-flex items-center justify-center min-h-[48px] px-md py-sm rounded-md bg-light-primary text-light-on-primary font-label text-label-lg shadow-sm hover:opacity-95 disabled:opacity-60 active:scale-[0.98] transition-transform duration-100 ease-out"
          >
            {submittingStatus === 'Menunggu MD'
              ? 'Mengirim...'
              : 'Ajukan Persetujuan'}
          </button>
        </div>
      </footer>

      <BarcodeScannerModal
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onSelectProduct={applyMasterProduct}
        onApplyRawCode={(code) => {
          setBarcode(code);
          setSku(code);
          onShowToast(`Barcode ${code} diterapkan`);
        }}
        webAppUrl={webAppUrl}
      />
    </div>
  );
}
