import { useMemo } from 'react';
import {
  FilterKey,
  ReturItem,
  dispositionToSlug,
  statusToSlug,
} from '../types/retur';
import { ReturnCard } from './ReturnCard';

interface DashboardViewProps {
  items: ReturItem[];
  searchQuery: string;
  onSearchChange: (value: string) => void;
  activeFilter: FilterKey;
  onFilterChange: (filter: FilterKey) => void;
  onSelectItem: (item: ReturItem) => void;
  onOpenForm: (openScanner?: boolean) => void;
  isLoading: boolean;
}

const FILTER_CHIPS: { key: FilterKey; label: string }[] = [
  { key: 'all', label: 'Semua' },
  { key: 'cuci-gudang', label: 'Cuci Gudang' },
  { key: 'kilo', label: 'Kilo' },
  { key: 'pemusnahan', label: 'Pemusnahan' },
  { key: 'draft', label: 'Draft' },
];

export function DashboardView({
  items,
  searchQuery,
  onSearchChange,
  activeFilter,
  onFilterChange,
  onSelectItem,
  onOpenForm,
  isLoading,
}: DashboardViewProps) {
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

  return (
    <div className="flex flex-col flex-1 relative">
      {/* Top Header matching Dashboard___Daftar_Pengajuan.html */}
      <header className="sticky top-0 z-20 bg-light-surface-container-lowest border-b border-light-outline-variant px-lg py-md">
        <div className="flex items-center justify-between gap-sm">
          <div className="flex items-center gap-sm min-w-0">
            <div className="w-9 h-9 rounded-[8px] bg-light-primary text-light-on-primary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                assignment_return
              </span>
            </div>
            <div className="min-w-0">
              <h1 className="font-headline text-headline-lg-mobile text-light-on-surface truncate">
                Action Plan Retur
              </h1>
              <p className="font-body text-body-sm text-light-on-surface-variant truncate">
                Gudang Utama · Toko 012
              </p>
            </div>
          </div>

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
      </header>

      <main className="flex-1 px-lg pt-lg pb-[104px] flex flex-col gap-lg">
        {/* Quick Summary Counters */}
        <section aria-label="Ringkasan Status Retur" className="flex flex-col gap-sm">
          <div className="grid grid-cols-2 gap-sm">
            <button
              type="button"
              onClick={() => onFilterChange('all')}
              className={`bg-light-surface-container-lowest border rounded-md p-md flex items-center justify-between text-left transition-colors ${
                activeFilter === 'all'
                  ? 'border-light-primary'
                  : 'border-light-outline-variant hover:border-light-primary/60'
              }`}
            >
              <div className="flex flex-col gap-xs">
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  Total Item
                </span>
                <span className="font-headline text-headline-lg-mobile text-light-on-surface tabular-nums">
                  {counts.total}
                </span>
              </div>
              <span
                className="material-symbols-outlined text-[22px] text-light-primary"
                aria-hidden="true"
              >
                inventory_2
              </span>
            </button>

            <button
              type="button"
              onClick={() =>
                onFilterChange(activeFilter === 'menunggu' ? 'all' : 'menunggu')
              }
              className={`bg-light-surface-container-lowest border rounded-md p-md flex items-center justify-between text-left transition-colors ${
                activeFilter === 'menunggu'
                  ? 'border-light-primary bg-pending-bg/25'
                  : 'border-light-outline-variant hover:border-light-primary/60'
              }`}
            >
              <div className="flex flex-col gap-xs">
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  Menunggu Persetujuan
                </span>
                <span className="font-headline text-headline-lg-mobile text-pending-text tabular-nums">
                  {counts.menunggu}
                </span>
              </div>
              <span
                className="material-symbols-outlined text-[22px] text-pending-text"
                aria-hidden="true"
              >
                hourglass_top
              </span>
            </button>
          </div>

          <div className="grid grid-cols-3 gap-sm">
            <button
              type="button"
              onClick={() =>
                onFilterChange(activeFilter === 'cuci-gudang' ? 'all' : 'cuci-gudang')
              }
              className={`bg-clearance-bg border rounded-md px-md py-sm flex flex-col gap-xs text-left transition-colors ${
                activeFilter === 'cuci-gudang'
                  ? 'border-clearance-accent ring-1 ring-clearance-accent/40'
                  : 'border-light-outline-variant'
              }`}
            >
              <span className="font-label text-label-sm text-clearance-text">
                Cuci Gudang
              </span>
              <span className="font-title text-title-md text-clearance-text tabular-nums">
                {counts.cuciGudang}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onFilterChange(activeFilter === 'kilo' ? 'all' : 'kilo')}
              className={`bg-bulk-bg border rounded-md px-md py-sm flex flex-col gap-xs text-left transition-colors ${
                activeFilter === 'kilo'
                  ? 'border-bulk-accent ring-1 ring-bulk-accent/40'
                  : 'border-light-outline-variant'
              }`}
            >
              <span className="font-label text-label-sm text-bulk-text">Kilo</span>
              <span className="font-title text-title-md text-bulk-text tabular-nums">
                {counts.kilo}
              </span>
            </button>

            <button
              type="button"
              onClick={() =>
                onFilterChange(activeFilter === 'pemusnahan' ? 'all' : 'pemusnahan')
              }
              className={`bg-disposal-bg border rounded-md px-md py-sm flex flex-col gap-xs text-left transition-colors ${
                activeFilter === 'pemusnahan'
                  ? 'border-disposal-accent ring-1 ring-disposal-accent/40'
                  : 'border-light-outline-variant'
              }`}
            >
              <span className="font-label text-label-sm text-disposal-text">
                Pemusnahan
              </span>
              <span className="font-title text-title-md text-disposal-text tabular-nums">
                {counts.pemusnahan}
              </span>
            </button>
          </div>
        </section>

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
          </div>
        </section>

        {/* Daftar Pengajuan Retur */}
        <section aria-label="Daftar Pengajuan Retur" className="flex flex-col gap-md">
          <div className="flex items-center justify-between">
            <h2 className="font-title text-title-sm text-light-on-surface">
              Daftar Pengajuan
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
                Coba ubah kata kunci pencarian atau pilih filter lain.
              </p>
            </div>
          )}
        </section>
      </main>

      {/* Floating Action Button (FAB) matching Dashboard___Daftar_Pengajuan.html */}
      <div className="fixed bottom-[76px] lg:bottom-2xl right-lg lg:right-2xl z-30">
        <button
          type="button"
          onClick={() => onOpenForm(false)}
          className="inline-flex items-center justify-center gap-sm min-h-[48px] px-xl py-md rounded-full bg-light-primary text-light-on-primary font-label text-label-lg shadow-lg hover:opacity-95 active:scale-[0.98] transition-transform duration-100 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            add
          </span>
          <span className="whitespace-nowrap">Tambah Produk Retur</span>
        </button>
      </div>
    </div>
  );
}
