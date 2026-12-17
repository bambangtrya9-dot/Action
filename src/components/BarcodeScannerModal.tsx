import { useEffect, useRef, useState } from 'react';
import { LOCAL_MASTER_CATALOG } from '../data/seedData';
import { searchMasterGas } from '../services/gasApi';
import { MasterProduct, formatRupiah } from '../types/retur';
import { ResilientImage } from './ResilientImage';

interface BarcodeScannerModalProps {
  open: boolean;
  onClose: () => void;
  onSelectProduct: (product: MasterProduct) => void;
  onApplyRawCode: (code: string) => void;
  webAppUrl: string;
}

interface BarcodeDetectorLike {
  detect: (source: HTMLVideoElement) => Promise<Array<{ rawValue?: string }>>;
}

export function BarcodeScannerModal({
  open,
  onClose,
  onSelectProduct,
  onApplyRawCode,
  webAppUrl,
}: BarcodeScannerModalProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<MasterProduct[]>(LOCAL_MASTER_CATALOG.slice(0, 5));
  const [searching, setSearching] = useState(false);
  const [sourceLabel, setSourceLabel] = useState<'sheet' | 'local'>('local');
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  const stopCamera = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    if (!open) {
      stopCamera();
      setCameraError(null);
      return;
    }
    return () => stopCamera();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const trimmed = query.trim();
    if (!trimmed) {
      setResults(LOCAL_MASTER_CATALOG.slice(0, 5));
      setSourceLabel('local');
      setSearching(false);
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setSearching(true);
      if (webAppUrl) {
        try {
          const remote = await searchMasterGas(webAppUrl, trimmed, 15);
          if (!cancelled) {
            setResults(remote);
            setSourceLabel('sheet');
            setSearching(false);
          }
          return;
        } catch {
          // Fall back to local catalog if GAS request fails
        }
      }
      const lower = trimmed.toLowerCase();
      const localMatches = LOCAL_MASTER_CATALOG.filter(
        (p) =>
          p.sku.toLowerCase().includes(lower) ||
          p.barcode.toLowerCase().includes(lower) ||
          p.nama.toLowerCase().includes(lower)
      );
      if (!cancelled) {
        setResults(localMatches);
        setSourceLabel('local');
        setSearching(false);
      }
    }, 260);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query, open, webAppUrl]);

  const startCamera = async () => {
    setCameraError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Kamera tidak tersedia di perangkat ini. Gunakan pencarian SKU/Barcode di bawah.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      setCameraActive(true);
      window.setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 60);

      const BarcodeDetectorCtor = (
        window as unknown as {
          BarcodeDetector?: new (opts?: { formats: string[] }) => BarcodeDetectorLike;
        }
      ).BarcodeDetector;

      if (BarcodeDetectorCtor) {
        const detector = new BarcodeDetectorCtor({
          formats: ['ean_13', 'ean_8', 'code_128', 'code_39', 'qr_code', 'upc_a'],
        });
        const scanLoop = async () => {
          if (!videoRef.current || !streamRef.current) return;
          try {
            if (videoRef.current.readyState >= 2) {
              const codes = await detector.detect(videoRef.current);
              const hit = codes.find((c) => c.rawValue);
              if (hit?.rawValue) {
                stopCamera();
                setQuery(hit.rawValue);
                return;
              }
            }
          } catch {
            // Continue scanning
          }
          rafRef.current = requestAnimationFrame(scanLoop);
        };
        rafRef.current = requestAnimationFrame(scanLoop);
      } else {
        setCameraError(
          'Kamera aktif, namun deteksi barcode otomatis tidak didukung browser ini. Ketik atau tempel kode barcode di kolom pencarian.'
        );
      }
    } catch {
      setCameraError('Izin kamera ditolak atau tidak tersedia. Silakan ketik SKU/Barcode secara manual.');
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-light-on-surface/70 flex items-end sm:items-center justify-center p-0 sm:p-lg"
      role="dialog"
      aria-modal="true"
      aria-label="Scan atau Cari MasterBarang"
    >
      <div className="w-full max-w-md bg-light-surface-container-lowest rounded-t-lg sm:rounded-lg border border-light-outline-variant shadow-xl flex flex-col max-h-[88vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-sm px-lg py-md border-b border-light-outline-variant">
          <div className="flex items-center gap-sm">
            <span className="material-symbols-outlined text-[22px] text-light-primary" aria-hidden="true">
              qr_code_scanner
            </span>
            <div>
              <h2 className="font-title text-title-md text-light-on-surface">
                Scan / Cari MasterBarang
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                {webAppUrl ? 'Terhubung ke sheet MasterBarang' : 'Katalog Lokal'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup scanner"
            className="w-[44px] h-[44px] rounded-md bg-light-surface-container-low text-light-on-surface flex items-center justify-center hover:bg-light-surface-container"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        <div className="p-lg flex flex-col gap-md overflow-y-auto">
          {/* Camera toggle */}
          {cameraActive ? (
            <div className="relative rounded-md overflow-hidden border border-light-outline-variant bg-light-on-surface">
              <video
                ref={videoRef}
                playsInline
                muted
                className="w-full h-[180px] object-cover"
              />
              <div className="pointer-events-none absolute inset-x-6 top-1/2 -translate-y-1/2 h-0.5 bg-light-error/90 shadow-sm" />
              <button
                type="button"
                onClick={stopCamera}
                className="absolute top-sm right-sm px-md py-xs rounded-full bg-light-on-surface/80 text-light-surface-container-lowest font-label text-label-sm"
              >
                Hentikan Kamera
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={startCamera}
              className="w-full min-h-[48px] px-md py-sm rounded-md bg-light-primary-container text-light-on-primary-container font-label text-label-lg flex items-center justify-center gap-sm hover:brightness-95 active:scale-[0.99] transition-transform"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                photo_camera
              </span>
              <span>Aktifkan Kamera Scanner</span>
            </button>
          )}

          {cameraError && (
            <p className="font-body text-body-sm text-clearance-text bg-clearance-bg rounded-md px-md py-sm">
              {cameraError}
            </p>
          )}

          {/* Manual / USB Scanner Input */}
          <div className="flex flex-col gap-xs">
            <label
              htmlFor="scannerSearchInput"
              className="font-label text-label-sm text-light-on-surface-variant"
            >
              Ketik atau Scan Barcode / SKU / Nama Item
            </label>
            <div className="relative flex items-center">
              <span
                className="material-symbols-outlined text-[20px] text-light-outline absolute left-md pointer-events-none"
                aria-hidden="true"
              >
                search
              </span>
              <input
                id="scannerSearchInput"
                type="text"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && query.trim()) {
                    e.preventDefault();
                    if (results.length > 0) {
                      onSelectProduct(results[0]);
                      onClose();
                    } else {
                      onApplyRawCode(query.trim());
                      onClose();
                    }
                  }
                }}
                placeholder="Contoh: 8992761139018 atau Susu UHT..."
                className="w-full min-h-[44px] pl-[40px] pr-md py-sm rounded-md bg-light-surface-container-lowest border border-light-outline-variant font-body text-body-md text-light-on-surface placeholder:text-light-outline focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
              />
            </div>
          </div>

          {/* Results List */}
          <div className="flex flex-col gap-sm">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-sm text-light-on-surface-variant">
                {searching
                  ? 'Mencari di MasterBarang...'
                  : query.trim()
                  ? `Hasil (${sourceLabel === 'sheet' ? 'Spreadsheet' : 'Lokal'})`
                  : 'Produk Cepat / Contoh'}
              </span>
              {query.trim() && (
                <button
                  type="button"
                  onClick={() => {
                    onApplyRawCode(query.trim());
                    onClose();
                  }}
                  className="font-label text-label-sm text-light-primary hover:underline"
                >
                  Pakai kode &ldquo;{query.trim()}&rdquo;
                </button>
              )}
            </div>

            {results.length > 0 ? (
              <div className="flex flex-col gap-sm">
                {results.map((prod) => (
                  <button
                    key={`${prod.sku}-${prod.barcode}`}
                    type="button"
                    onClick={() => {
                      onSelectProduct(prod);
                      onClose();
                    }}
                    className="w-full text-left flex items-center gap-md p-sm rounded-md border border-light-outline-variant hover:border-light-primary bg-light-surface-container-lowest active:scale-[0.99] transition-all"
                  >
                    <ResilientImage
                      src={prod.imageLink}
                      alt={prod.nama}
                      className="w-12 h-12 rounded-[8px] object-cover shrink-0 border border-light-surface-container bg-light-surface-container-low"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-sm">
                        <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums truncate">
                          {prod.sku || prod.barcode}
                        </span>
                        {prod.harga > 0 && (
                          <span className="font-mono text-mono-sm text-light-primary tabular-nums shrink-0">
                            {formatRupiah(prod.harga)}
                          </span>
                        )}
                      </div>
                      <p className="font-title text-title-sm text-light-on-surface truncate">
                        {prod.nama}
                      </p>
                      <p className="font-body text-body-sm text-light-on-surface-variant truncate">
                        {[prod.barcode, prod.kategori].filter(Boolean).join(' · ')}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <div className="rounded-md border border-light-outline-variant bg-light-surface-container-low p-lg text-center flex flex-col items-center gap-xs">
                <span className="material-symbols-outlined text-[24px] text-light-outline" aria-hidden="true">
                  search_off
                </span>
                <p className="font-title text-title-sm text-light-on-surface">
                  Barang tidak ditemukan di MasterBarang
                </p>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Anda tetap bisa memakai kode ini dan mengisi detail produk secara manual.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
