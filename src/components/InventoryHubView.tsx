import { useMemo } from 'react';
import {
  FilterKey,
  ReturItem,
  dispositionToSlug,
  statusToSlug,
} from '../types/retur';
import { PWAInstallButton } from './PWAInstallButton';
import { ReturnCard } from './ReturnCard';

interface InventoryHubViewProps {
  items: ReturItem[];
  searchQuery: string;
  onSearchChange: (value: string) => void;
  activeFilter: FilterKey;
  onFilterChange: (filter: FilterKey) => void;
  onSelectItem: (item: ReturItem) => void;
  onOpenForm: (openScanner?: boolean) => void;
  onOpenSyncModal: () => void;
  syncState: 'synced' | 'syncing' | 'local';
  spreadsheetName?: string;
  isLoading: boolean;
}

const FILTER_CHIPS: { key: FilterKey; label: string }[] = [
  { key: 'all', label: 'Semua' },
  { key: 'cuci-gudang', label: 'Cuci Gudang' },
  { key: 'kilo', label: 'Kilo' },
  { key: 'pemusnahan', label: 'Pemusnahan' },
  { key: 'draft', label: 'Draft' },
];

export function InventoryHubView({
  items,
  searchQuery,
  onSearchChange,
  activeFilter,
  onFilterChange,
  onSelectItem,
  onOpenForm,
  onOpenSyncModal,
  syncState,
  spreadsheetName,
  isLoading,
}: InventoryHubViewProps) {
  const counts = useMemo(() => {
    let menunggu = 0;
    let cuciGudang = 0;
    let kilo = 0;
    let pemusnahan = 0;

    items.forEach((item) => {
      if (statusToSlug(item.status) === 'menunggu') menunggu += 1;
      const disp = dispositionToSlug(item.usulan);
      if (disp === 'cuci-gudang') cuciGudang += 1;
      else if (disp === 'kilo') kilo += 1;
      else if (disp === 'pemusnahan') pemusnahan += 1;
    });

    return {
      total: items.length,
      menunggu,
      cuciGudang,
      kilo,
      pemusnahan,
    };
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      const disp = dispositionToSlug(item.usulan);
      const status = statusToSlug(item.status);
      const matchesFilter =
        activeFilter === 'all' ||
        (activeFilter === 'draft' ||
        activeFilter === 'menunggu' ||
        activeFilter === 'disetujui' ||
        activeFilter === 'selesai'
          ? status === activeFilter
          : disp === activeFilter);

      if (!matchesFilter) return false;
      if (!q) return true;

      const haystack = [
        item.id,
        item.sku,
        item.barcode,
        item.nama,
        item.supplier,
        item.md,
        item.usulan,
        item.status,
      ]
        .join(' ')
        .toLowerCase();

      return haystack.includes(q);
    });
  }, [items, searchQuery, activeFilter]);

  const activeFilterBanner =
    activeFilter === 'menunggu'
      ? 'Antrean MD'
      : activeFilter === 'disetujui'
      ? 'Disetujui'
      : activeFilter === 'selesai'
      ? 'Selesai'
      : null;

  return (
    <div className="flex flex-col flex-1">
      {/* Hub Top Header */}
      <header className="sticky top-0 z-20 bg-light-surface-container-lowest border-b border-light-outline-variant px-lg py-md">
        <div className="flex items-center justify-between gap-sm">
          <div className="flex items-center gap-sm min-w-0">
            <div className="w-10 h-10 rounded-md bg-light-primary text-light-on-primary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                warehouse
              </span>
            </div>
            <div className="min-w-0 flex flex-col">
              <div className="flex items-center gap-xs flex-wrap">
                <h1 className="font-headline text-headline-lg-mobile text-light-on-surface whitespace-nowrap">
                  Inventory Hub
                </h1>
                <button
                  type="button"
                  onClick={onOpenSyncModal}
                  title="Status koneksi Google Spreadsheet"
                  className={`inline-flex items-center gap-xs px-sm py-xs rounded-full transition-opacity hover:opacity-90 active:scale-[0.97] ${
                    syncState === 'synced'
                      ? 'bg-approved-bg text-approved-text'
                      : syncState === 'syncing'
                      ? 'bg-pending-bg text-pending-text'
                      : 'bg-clearance-bg text-clearance-text'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      syncState === 'synced'
                        ? 'bg-approved-accent'
                        : syncState === 'syncing'
                        ? 'bg-light-primary animate-pulse'
                        : 'bg-clearance-accent'
                    }`}
                  />
                  <span className="font-label text-label-sm whitespace-nowrap">
                    {syncState === 'synced'
                      ? 'Sinkron'
                      : syncState === 'syncing'
                      ? 'Menyinkron...'
                      : 'Mode Lokal'}
                  </span>
                </button>
              </div>
              <p className="font-body text-body-sm text-light-on-surface-variant truncate">
                {spreadsheetName ? `${spreadsheetName} · Toko 012` : 'Gudang Utama · Toko 012'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-xs shrink-0">
            <PWAInstallButton variant="compact" />
            <button
              type="button"
              aria-label="Scan Barcode Cepat"
              onClick={() => onOpenForm(true)}
              className="inline-flex items-center justify-center w-[44px] h-[44px] rounded-md bg-light-primary-container text-light-on-primary-container shrink-0 hover:brightness-95 active:scale-[0.96] transition-transform duration-100 ease-out"
            >
              <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                qr_code_scanner
              </span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 px-lg pt-lg pb-2xl flex flex-col gap-lg">
        {/* Top Row: Hub KPI Card + Aksi Cepat (stacks on mobile, 2-col balanced on desktop) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-lg items-stretch">
          {/* Hub KPI Overview Card */}
          <section
            aria-label="Ringkasan Inventory Hub"
            className="lg:col-span-7 bg-light-primary text-light-on-primary rounded-md p-lg flex flex-col justify-between gap-md shadow-sm"
          >
            <div className="flex items-start justify-between gap-sm">
              <div className="flex flex-col gap-xs">
                <span className="font-label text-label-sm text-light-on-primary/90">
                  Total Stok Retur Aktif
                </span>
                <div className="flex items-baseline gap-sm">
                  <span className="font-headline text-headline-lg text-light-on-primary tabular-nums">
                    {counts.total}
                  </span>
                  <span className="font-body text-body-sm text-light-on-primary/90">
                    SKU tercatat
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  onFilterChange(activeFilter === 'menunggu' ? 'all' : 'menunggu')
                }
                className="inline-flex items-center gap-xs px-md py-xs rounded-full bg-light-surface-container-lowest text-light-primary font-label text-label-sm shrink-0 hover:bg-light-primary-container active:scale-[0.97] transition-transform duration-100"
              >
                <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                  hourglass_top
                </span>
                <span className="tabular-nums whitespace-nowrap">
                  {counts.menunggu} Antrean MD
                </span>
              </button>
            </div>

            <div className="grid grid-cols-3 gap-sm pt-sm border-t border-light-on-primary/20">
              <button
                type="button"
                onClick={() =>
                  onFilterChange(activeFilter === 'cuci-gudang' ? 'all' : 'cuci-gudang')
                }
                className={`rounded-[8px] px-sm py-sm text-left flex flex-col gap-xs transition-colors ${
                  activeFilter === 'cuci-gudang'
                    ? 'bg-light-surface-container-lowest/25 ring-1 ring-light-on-primary/50'
                    : 'bg-light-surface-container-lowest/10 hover:bg-light-surface-container-lowest/20'
                }`}
              >
                <span className="font-label text-label-sm text-light-on-primary/95">
                  Cuci Gudang
                </span>
                <span className="font-title text-title-md text-light-on-primary tabular-nums">
                  {counts.cuciGudang}
                </span>
              </button>

              <button
                type="button"
                onClick={() => onFilterChange(activeFilter === 'kilo' ? 'all' : 'kilo')}
                className={`rounded-[8px] px-sm py-sm text-left flex flex-col gap-xs transition-colors ${
                  activeFilter === 'kilo'
                    ? 'bg-light-surface-container-lowest/25 ring-1 ring-light-on-primary/50'
                    : 'bg-light-surface-container-lowest/10 hover:bg-light-surface-container-lowest/20'
                }`}
              >
                <span className="font-label text-label-sm text-light-on-primary/95">
                  Kilo
                </span>
                <span className="font-title text-title-md text-light-on-primary tabular-nums">
                  {counts.kilo}
                </span>
              </button>

              <button
                type="button"
                onClick={() =>
                  onFilterChange(activeFilter === 'pemusnahan' ? 'all' : 'pemusnahan')
                }
                className={`rounded-[8px] px-sm py-sm text-left flex flex-col gap-xs transition-colors ${
                  activeFilter === 'pemusnahan'
                    ? 'bg-light-surface-container-lowest/25 ring-1 ring-light-on-primary/50'
                    : 'bg-light-surface-container-lowest/10 hover:bg-light-surface-container-lowest/20'
                }`}
              >
                <span className="font-label text-label-sm text-light-on-primary/95">
                  Pemusnahan
                </span>
                <span className="font-title text-title-md text-light-on-primary tabular-nums">
                  {counts.pemusnahan}
                </span>
              </button>
            </div>
          </section>

          {/* Aksi Cepat Hub */}
          <section
            aria-label="Aksi Cepat Hub"
            className="lg:col-span-5 flex flex-col justify-between gap-sm"
          >
            <h2 className="font-title text-title-sm text-light-on-surface">Aksi Cepat</h2>
            <div className="grid grid-cols-4 lg:grid-cols-2 gap-sm flex-1">
              <button
                type="button"
                onClick={() => onOpenForm(true)}
                className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md py-md px-xs flex flex-col items-center justify-center gap-xs text-center hover:border-light-primary active:scale-[0.97] transition-all duration-100 ease-out"
              >
                <span className="w-10 h-10 rounded-[8px] bg-light-primary-container text-light-on-primary-container flex items-center justify-center">
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                    qr_code_scanner
                  </span>
                </span>
                <span className="font-label text-label-sm text-light-on-surface whitespace-nowrap">
                  Scan SKU
                </span>
              </button>

              <button
                type="button"
                onClick={() => onOpenForm(false)}
                className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md py-md px-xs flex flex-col items-center justify-center gap-xs text-center hover:border-light-primary active:scale-[0.97] transition-all duration-100 ease-out"
              >
                <span className="w-10 h-10 rounded-[8px] bg-light-primary-container text-light-on-primary-container flex items-center justify-center">
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                    add_box
                  </span>
                </span>
                <span className="font-label text-label-sm text-light-on-surface whitespace-nowrap">
                  Input Baru
                </span>
              </button>

              <button
                type="button"
                onClick={() =>
                  onFilterChange(activeFilter === 'cuci-gudang' ? 'all' : 'cuci-gudang')
                }
                className={`bg-light-surface-container-lowest border rounded-md py-md px-xs flex flex-col items-center justify-center gap-xs text-center hover:border-light-primary active:scale-[0.97] transition-all duration-100 ease-out ${
                  activeFilter === 'cuci-gudang'
                    ? 'border-clearance-accent bg-clearance-bg/40'
                    : 'border-light-outline-variant'
                }`}
              >
                <span className="w-10 h-10 rounded-[8px] bg-clearance-bg text-clearance-text flex items-center justify-center">
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                    sell
                  </span>
                </span>
                <span className="font-label text-label-sm text-light-on-surface whitespace-nowrap">
                  Clearance
                </span>
              </button>

              <button
                type="button"
                onClick={() =>
                  onFilterChange(activeFilter === 'disetujui' ? 'all' : 'disetujui')
                }
                className={`bg-light-surface-container-lowest border rounded-md py-md px-xs flex flex-col items-center justify-center gap-xs text-center hover:border-light-primary active:scale-[0.97] transition-all duration-100 ease-out ${
                  activeFilter === 'disetujui'
                    ? 'border-approved-accent bg-approved-bg/40'
                    : 'border-light-outline-variant'
                }`}
              >
                <span className="w-10 h-10 rounded-[8px] bg-approved-bg text-approved-text flex items-center justify-center">
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                    task_alt
                  </span>
                </span>
                <span className="font-label text-label-sm text-light-on-surface whitespace-nowrap">
                  Disetujui
                </span>
              </button>
            </div>
          </section>
        </div>

        {/* Search & Filter Chips */}
        <section aria-label="Pencarian dan Filter" className="flex flex-col gap-md">
          <label className="flex flex-col gap-xs">
            <span className="sr-only">Cari SKU, Nama Produk, Supplier, atau MD</span>
            <div className="relative flex items-center">
              <span
                className="material-symbols-outlined text-[20px] text-light-outline absolute left-md pointer-events-none"
                aria-hidden="true"
              >
                search
              </span>
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Cari SKU, Produk, Supplier, atau MD..."
                className="w-full min-h-[44px] pl-[40px] pr-md py-sm rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-body-md text-light-on-surface placeholder:text-light-outline focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
              />
            </div>
          </label>

          <div
            className="flex items-center gap-sm overflow-x-auto no-scrollbar pb-xs"
            role="group"
            aria-label="Filter disposisi"
          >
            {FILTER_CHIPS.map((chip) => {
              const isSelected = activeFilter === chip.key;
              return (
                <button
                  key={chip.key}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onFilterChange(chip.key)}
                  className={
                    isSelected
                      ? 'inline-flex items-center min-h-[36px] px-md py-xs rounded-full bg-light-primary text-light-on-primary font-label text-label-sm whitespace-nowrap shrink-0 transition-colors'
                      : 'inline-flex items-center min-h-[36px] px-md py-xs rounded-full bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface-variant font-label text-label-sm whitespace-nowrap shrink-0 hover:border-light-primary transition-colors'
                  }
                >
                  {chip.label}
                </button>
              );
            })}
            {activeFilterBanner && (
              <button
                type="button"
                onClick={() => onFilterChange('all')}
                className="inline-flex items-center gap-xs min-h-[36px] px-md py-xs rounded-full bg-light-primary-container text-light-on-primary-container font-label text-label-sm whitespace-nowrap shrink-0"
              >
                <span>Status: {activeFilterBanner}</span>
                <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                  close
                </span>
              </button>
            )}
          </div>
        </section>

        {/* Antrean Inventory Retur */}
        <section aria-label="Daftar Pengajuan Retur" className="flex flex-col gap-md">
          <div className="flex items-center justify-between">
            <h2 className="font-title text-title-sm text-light-on-surface">
              Antrean Inventory Retur
            </h2>
            <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
              {filteredItems.length} item ditampilkan
            </span>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-md">
              {[1, 2, 3, 4].map((idx) => (
                <div
                  key={idx}
                  className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-md animate-pulse flex items-start gap-md"
                >
                  <div className="w-16 h-16 rounded-[8px] bg-light-surface-container shrink-0" />
                  <div className="flex-1 flex flex-col gap-sm">
                    <div className="h-3 w-24 rounded bg-light-surface-container" />
                    <div className="h-4 w-3/4 rounded bg-light-surface-container" />
                    <div className="h-3 w-1/2 rounded bg-light-surface-container-low" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredItems.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-md">
              {filteredItems.map((item) => (
                <ReturnCard key={item.id} item={item} onSelect={onSelectItem} />
              ))}
            </div>
          ) : (
            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-2xl text-center flex flex-col items-center gap-sm">
              <span
                className="material-symbols-outlined text-[32px] text-light-outline"
                aria-hidden="true"
              >
                search_off
              </span>
              <p className="font-title text-title-sm text-light-on-surface">
                Tidak ada data retur ditemukan
              </p>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                {items.length === 0
                  ? 'Belum ada pengajuan retur tercatat. Tambahkan produk retur pertama Anda.'
                  : 'Coba ubah kata kunci pencarian atau pilih filter lain.'}
              </p>
              {items.length === 0 ? (
                <button
                  type="button"
                  onClick={() => onOpenForm(false)}
                  className="mt-xs inline-flex items-center gap-xs min-h-[44px] px-lg rounded-md bg-light-primary text-light-on-primary font-label text-label-lg"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    add
                  </span>
                  <span>Tambah Produk Retur</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onSearchChange('');
                    onFilterChange('all');
                  }}
                  className="mt-xs inline-flex items-center gap-xs min-h-[40px] px-md rounded-md border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-label text-label-sm"
                >
                  Reset Filter
                </button>
              )}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
