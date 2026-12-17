import { useEffect, useState } from 'react';
import {
  ReturItem,
  StatusLabel,
  buildStatusTimeline,
  formatRupiah,
  formatTanggalId,
  getMdCategory,
  shortSupplierName,
  statusToSlug,
} from '../types/retur';
import { ResilientImage } from './ResilientImage';
import { DispositionBadge, StatusBadge } from './StatusBadges';

interface DetailPengajuanViewProps {
  item: ReturItem | null;
  allItems: ReturItem[];
  onSelectItem: (item: ReturItem) => void;
  onBack: () => void;
  onUpdateStatus: (id: string, newStatus: StatusLabel) => Promise<void>;
  onDeleteItem: (id: string) => Promise<void>;
}

export function DetailPengajuanView({
  item,
  allItems,
  onSelectItem,
  onBack,
  onUpdateStatus,
  onDeleteItem,
}: DetailPengajuanViewProps) {
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    setActivePhotoIdx(0);
    setLightboxOpen(false);
    setConfirmDelete(false);
  }, [item?.id]);

  if (!item) {
    return (
      <div className="flex flex-col flex-1">
        <header className="sticky top-0 z-20 bg-light-surface-container-lowest border-b border-light-outline-variant px-lg py-md">
          <div className="flex items-center gap-sm">
            <button
              type="button"
              onClick={onBack}
              aria-label="Kembali ke Dashboard"
              className="inline-flex items-center justify-center w-[44px] h-[44px] rounded-md bg-light-surface-container-low text-light-on-surface shrink-0"
            >
              <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                arrow_back
              </span>
            </button>
            <h1 className="font-headline text-headline-lg-mobile text-light-on-surface">
              Detail Pengajuan
            </h1>
          </div>
        </header>
        <main className="flex-1 p-lg flex items-center justify-center">
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-2xl text-center flex flex-col items-center gap-sm max-w-sm">
            <span className="material-symbols-outlined text-[32px] text-light-outline" aria-hidden="true">
              history
            </span>
            <p className="font-title text-title-sm text-light-on-surface">
              Belum ada pengajuan dipilih
            </p>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Pilih salah satu kartu retur dari Inventory Hub untuk melihat detail dan riwayat statusnya.
            </p>
            <button
              type="button"
              onClick={onBack}
              className="mt-xs min-h-[44px] px-lg rounded-md bg-light-primary text-light-on-primary font-label text-label-lg"
            >
              Kembali ke Hub Retur
            </button>
          </div>
        </main>
      </div>
    );
  }

  const photos = item.fotoLinks;
  const currentPhoto = photos[activePhotoIdx] || '';
  const statusSlug = statusToSlug(item.status);
  const timeline = buildStatusTimeline(item);

  const handleStatusChange = async (next: StatusLabel) => {
    setUpdating(true);
    try {
      await onUpdateStatus(item.id, next);
    } finally {
      setUpdating(false);
    }
  };

  const handleConfirmDelete = async () => {
    setUpdating(true);
    try {
      await onDeleteItem(item.id);
    } finally {
      setUpdating(false);
      setConfirmDelete(false);
    }
  };

  return (
    <div className="flex flex-col flex-1">
      {/* Contextual Header */}
      <header className="sticky top-0 z-20 bg-light-surface-container-lowest border-b border-light-outline-variant px-lg py-md">
        <div className="flex items-center justify-between gap-sm">
          <div className="flex items-center gap-sm min-w-0">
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
                Detail Pengajuan
              </h1>
              <p className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums truncate">
                {item.id}
              </p>
            </div>
          </div>

          <StatusBadge status={item.status} size="md" />
        </div>
      </header>

      <main className="flex-1 px-lg pt-lg pb-2xl flex flex-col gap-lg">
        {/* Quick switcher when browsing Riwayat */}
        {allItems.length > 1 && (
          <div
            className="flex items-center gap-sm overflow-x-auto no-scrollbar pb-xs"
            aria-label="Pilih riwayat pengajuan lain"
          >
            {allItems.slice(0, 12).map((entry) => {
              const isCurrent = entry.id === item.id;
              return (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => onSelectItem(entry)}
                  className={`inline-flex items-center gap-xs min-h-[36px] px-md py-xs rounded-full font-mono text-mono-sm whitespace-nowrap shrink-0 transition-colors ${
                    isCurrent
                      ? 'bg-light-primary text-light-on-primary'
                      : 'bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface-variant hover:border-light-primary'
                  }`}
                >
                  <span>{entry.sku || entry.id}</span>
                </button>
              );
            })}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-lg items-start">
          {/* Left Column: Photo Gallery + Structured Info Grid */}
          <div className="lg:col-span-6 flex flex-col gap-lg">
            {/* Swipeable / Expandable Photo Gallery */}
            <section aria-label="Galeri Foto Kerusakan" className="flex flex-col gap-sm">
              <div className="relative rounded-md overflow-hidden border border-light-outline-variant bg-light-surface-container-low">
                <ResilientImage
                  src={currentPhoto}
                  alt={`Foto kondisi kemasan ${item.nama}`}
                  className="w-full h-[220px] sm:h-[260px] object-cover"
                  fallbackIcon="photo_camera"
                />

                {photos.length > 0 && (
                  <>
                    <div className="absolute bottom-sm left-sm px-sm py-xs rounded-full bg-light-on-surface/80 text-light-surface-container-lowest">
                      <span className="font-mono text-mono-sm tabular-nums">
                        {activePhotoIdx + 1} / {photos.length}
                      </span>
                    </div>
                    <button
                      type="button"
                      aria-label="Perbesar foto"
                      onClick={() => setLightboxOpen(true)}
                      className="absolute bottom-sm right-sm w-[40px] h-[40px] rounded-full bg-light-on-surface/80 text-light-surface-container-lowest flex items-center justify-center hover:bg-light-on-surface transition-colors"
                    >
                      <span
                        className="material-symbols-outlined text-[20px]"
                        aria-hidden="true"
                      >
                        open_in_full
                      </span>
                    </button>
                  </>
                )}
              </div>

              {photos.length > 1 && (
                <div className="flex items-center gap-sm overflow-x-auto no-scrollbar">
                  {photos.map((photoUrl, idx) => (
                    <button
                      key={`${photoUrl.slice(0, 32)}-${idx}`}
                      type="button"
                      onClick={() => setActivePhotoIdx(idx)}
                      className={`w-16 h-16 rounded-[8px] overflow-hidden bg-light-surface-container-low shrink-0 transition-all ${
                        idx === activePhotoIdx
                          ? 'border-2 border-light-primary'
                          : 'border border-light-outline-variant opacity-80 hover:opacity-100'
                      }`}
                    >
                      <ResilientImage
                        src={photoUrl}
                        alt={`Thumbnail ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </section>

            {/* Structured Info Grid */}
            <section
              aria-label="Informasi Produk Retur"
              className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-lg flex flex-col gap-md"
            >
              <h2 className="font-title text-title-md text-light-on-surface">
                {item.nama}
              </h2>

              <div className="grid grid-cols-2 gap-md pt-sm border-t border-light-surface-container">
                <div className="flex flex-col gap-xs">
                  <span className="font-label text-label-sm text-light-on-surface-variant">
                    SKU / Barcode
                  </span>
                  <span className="font-mono text-mono-md text-light-on-surface tabular-nums break-all">
                    {item.sku || item.barcode || '-'}
                  </span>
                  {item.barcode && item.barcode !== item.sku && (
                    <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                      {item.barcode}
                    </span>
                  )}
                </div>

                <div className="flex flex-col gap-xs">
                  <span className="font-label text-label-sm text-light-on-surface-variant">
                    Qty Retur
                  </span>
                  <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                    {item.qty} {item.satuan}
                  </span>
                </div>

                <div className="flex flex-col gap-xs">
                  <span className="font-label text-label-sm text-light-on-surface-variant">
                    Supplier
                  </span>
                  <span className="font-body text-body-md text-light-on-surface">
                    {shortSupplierName(item.supplier) || '-'}
                  </span>
                </div>

                <div className="flex flex-col gap-xs">
                  <span className="font-label text-label-sm text-light-on-surface-variant">
                    Merchandiser (MD)
                  </span>
                  <span className="font-body text-body-md text-light-on-surface">
                    {item.md} ({item.mdCategory || getMdCategory(item.md)})
                  </span>
                </div>

                {(item.harga > 0 || item.hargaBeli > 0) && (
                  <>
                    <div className="flex flex-col gap-xs">
                      <span className="font-label text-label-sm text-light-on-surface-variant">
                        Harga Jual / Total
                      </span>
                      <span className="font-mono text-mono-md text-light-primary tabular-nums">
                        {formatRupiah(item.totalNilaiJual)}
                      </span>
                      <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                        @ {formatRupiah(item.harga)}
                      </span>
                    </div>

                    <div className="flex flex-col gap-xs">
                      <span className="font-label text-label-sm text-light-on-surface-variant">
                        Harga Beli / Total
                      </span>
                      <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                        {formatRupiah(item.totalNilaiBeli)}
                      </span>
                      <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                        @ {formatRupiah(item.hargaBeli)}
                      </span>
                    </div>
                  </>
                )}

                <div className="flex flex-col gap-xs">
                  <span className="font-label text-label-sm text-light-on-surface-variant">
                    Tanggal Pengajuan
                  </span>
                  <span className="font-mono text-mono-sm text-light-on-surface tabular-nums">
                    {formatTanggalId(item.timestamp)}
                  </span>
                </div>

                <div className="flex flex-col gap-xs">
                  <span className="font-label text-label-sm text-light-on-surface-variant">
                    Status Pengajuan
                  </span>
                  <div>
                    <StatusBadge status={item.status} />
                  </div>
                </div>
              </div>
            </section>
          </div>

          {/* Right Column: Keterangan & Usulan + Timeline + Actions */}
          <div className="lg:col-span-6 flex flex-col gap-lg">
            {/* Highlighted Card: Keterangan Kerusakan & Usulan Tindakan */}
            <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-lg flex flex-col gap-md">
              <div className="flex flex-col gap-xs">
                <div className="flex items-center gap-sm">
                  <span
                    className="material-symbols-outlined text-[18px] text-light-primary"
                    aria-hidden="true"
                  >
                    report_problem
                  </span>
                  <h3 className="font-title text-title-sm text-light-on-surface">
                    Keterangan Kerusakan
                  </h3>
                </div>
                <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                  {item.keterangan || 'Tidak ada keterangan kerusakan tambahan.'}
                </p>
              </div>

              <div className="pt-md border-t border-light-surface-container flex flex-col gap-sm">
                <div className="flex items-center justify-between gap-sm">
                  <h3 className="font-title text-title-sm text-light-on-surface">
                    Usulan Tindakan
                  </h3>
                  <DispositionBadge usulan={item.usulan} size="md" useExactLabel />
                </div>
                <p className="font-body text-body-md text-light-on-surface">
                  {item.catatan || 'Menunggu catatan eksekusi lebih lanjut dari MD.'}
                </p>
              </div>
            </article>

            {/* Approval Timeline / Status Tracker */}
            <section
              aria-label="Riwayat Persetujuan"
              className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-lg flex flex-col gap-md"
            >
              <h2 className="font-title text-title-md text-light-on-surface">
                Riwayat Status
              </h2>

              <ol className="flex flex-col gap-md">
                {timeline.map((step) => {
                  const isDone = step.state === 'done';
                  const isActive = step.state === 'active';
                  const icon =
                    step.step === 'selesai'
                      ? isDone
                        ? 'verified'
                        : 'storefront'
                      : step.step === 'disetujui'
                      ? isDone
                        ? 'check_circle'
                        : 'schedule'
                      : isDone
                      ? 'check'
                      : 'radio_button_unchecked';

                  return (
                    <li key={step.step} className="flex items-start gap-md">
                      <div
                        className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                          isDone
                            ? 'bg-approved-bg text-approved-text'
                            : isActive
                            ? 'bg-light-primary-container text-light-on-primary-container'
                            : 'bg-light-surface-container-low text-light-outline'
                        }`}
                      >
                        <span
                          className="material-symbols-outlined text-[16px]"
                          aria-hidden="true"
                        >
                          {icon}
                        </span>
                      </div>

                      <div className="flex-1 min-w-0 flex flex-col gap-xs">
                        <div className="flex items-center justify-between gap-sm">
                          <span
                            className={`font-title text-title-sm ${
                              step.step === 'disetujui' && isDone
                                ? 'text-approved-text'
                                : isActive
                                ? 'text-light-primary'
                                : 'text-light-on-surface'
                            }`}
                          >
                            {step.title}
                          </span>
                          <span
                            className={`tabular-nums shrink-0 ${
                              isActive
                                ? 'font-label text-label-sm text-light-primary'
                                : 'font-mono text-mono-sm text-light-on-surface-variant'
                            }`}
                          >
                            {step.timeLabel}
                          </span>
                        </div>
                        <p className="font-body text-body-sm text-light-on-surface-variant text-pretty">
                          {step.description}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </section>

            {/* Workflow Status Actions */}
            <section
              aria-label="Aksi Status Pengajuan"
              className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-lg flex flex-col gap-md"
            >
              <h2 className="font-title text-title-sm text-light-on-surface">
                Tindak Lanjut Pengajuan
              </h2>

              <div className="flex flex-wrap gap-sm">
                {statusSlug === 'draft' && (
                  <button
                    type="button"
                    disabled={updating}
                    onClick={() => handleStatusChange('Menunggu MD')}
                    className="flex-1 min-h-[44px] px-md rounded-md bg-light-primary text-light-on-primary font-label text-label-lg hover:opacity-95 disabled:opacity-60 active:scale-[0.98] transition-transform"
                  >
                    {updating ? 'Memproses...' : 'Ajukan ke MD'}
                  </button>
                )}

                {statusSlug === 'menunggu' && (
                  <button
                    type="button"
                    disabled={updating}
                    onClick={() => handleStatusChange('Disetujui')}
                    className="flex-1 min-h-[44px] px-md rounded-md bg-approved-accent text-light-on-primary font-label text-label-lg hover:opacity-95 disabled:opacity-60 active:scale-[0.98] transition-transform"
                  >
                    {updating ? 'Memproses...' : 'Setujui (MD / Manager)'}
                  </button>
                )}

                {statusSlug === 'disetujui' && (
                  <button
                    type="button"
                    disabled={updating}
                    onClick={() => handleStatusChange('Selesai')}
                    className="flex-1 min-h-[44px] px-md rounded-md bg-light-primary text-light-on-primary font-label text-label-lg hover:opacity-95 disabled:opacity-60 active:scale-[0.98] transition-transform"
                  >
                    {updating ? 'Memproses...' : 'Tandai Selesai Eksekusi'}
                  </button>
                )}

                {statusSlug === 'selesai' && (
                  <div className="w-full rounded-[8px] bg-approved-bg text-approved-text px-md py-sm flex items-center gap-sm">
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      verified
                    </span>
                    <span className="font-label text-label-sm">
                      Eksekusi disposisi retur telah selesai.
                    </span>
                  </div>
                )}

                {!confirmDelete ? (
                  <button
                    type="button"
                    disabled={updating}
                    onClick={() => setConfirmDelete(true)}
                    className="min-h-[44px] px-md rounded-md border border-light-outline-variant bg-light-surface-container-lowest text-disposal-text font-label text-label-sm hover:bg-disposal-bg/50 disabled:opacity-60 transition-colors"
                  >
                    Hapus
                  </button>
                ) : (
                  <div className="w-full rounded-[8px] bg-disposal-bg/70 border border-disposal-accent/40 p-sm flex items-center justify-between gap-sm">
                    <span className="font-body text-body-sm text-disposal-text">
                      Hapus pengajuan ini dari daftar?
                    </span>
                    <div className="flex items-center gap-xs shrink-0">
                      <button
                        type="button"
                        disabled={updating}
                        onClick={() => setConfirmDelete(false)}
                        className="min-h-[36px] px-md rounded-sm bg-light-surface-container-lowest text-light-on-surface font-label text-label-sm border border-light-outline-variant"
                      >
                        Batal
                      </button>
                      <button
                        type="button"
                        disabled={updating}
                        onClick={handleConfirmDelete}
                        className="min-h-[36px] px-md rounded-sm bg-disposal-accent text-light-on-error font-label text-label-sm"
                      >
                        {updating ? 'Menghapus...' : 'Ya, Hapus'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </section>
          </div>
        </div>
      </main>

      {/* Lightbox Modal */}
      {lightboxOpen && currentPhoto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Pratinjau foto penuh"
          onClick={() => setLightboxOpen(false)}
          className="fixed inset-0 z-50 bg-light-on-surface/90 flex flex-col items-center justify-center p-lg"
        >
          <div
            className="w-full max-w-2xl flex items-center justify-between mb-md"
            onClick={(e) => e.stopPropagation()}
          >
            <span className="font-mono text-mono-md text-light-surface-container-lowest tabular-nums">
              Foto {activePhotoIdx + 1} / {photos.length}
            </span>
            <button
              type="button"
              aria-label="Tutup pratinjau foto"
              onClick={() => setLightboxOpen(false)}
              className="w-[44px] h-[44px] rounded-full bg-light-surface-container-lowest text-light-on-surface flex items-center justify-center"
            >
              <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                close
              </span>
            </button>
          </div>

          <div
            className="relative max-w-2xl w-full flex items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            <ResilientImage
              src={currentPhoto}
              alt="Pratinjau foto penuh"
              className="max-w-full max-h-[75vh] rounded-md object-contain"
            />
          </div>

          {photos.length > 1 && (
            <div
              className="flex items-center gap-md mt-md"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() =>
                  setActivePhotoIdx((prev) => (prev - 1 + photos.length) % photos.length)
                }
                className="min-h-[44px] px-lg rounded-full bg-light-surface-container-lowest/15 text-light-surface-container-lowest font-label text-label-sm hover:bg-light-surface-container-lowest/25"
              >
                Sebelumnya
              </button>
              <button
                type="button"
                onClick={() => setActivePhotoIdx((prev) => (prev + 1) % photos.length)}
                className="min-h-[44px] px-lg rounded-full bg-light-surface-container-lowest/15 text-light-surface-container-lowest font-label text-label-sm hover:bg-light-surface-container-lowest/25"
              >
                Berikutnya
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
