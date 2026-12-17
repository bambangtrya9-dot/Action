import { useCallback, useEffect, useState } from 'react';
import { DashboardView } from './components/DashboardView';
import { DetailPengajuanView } from './components/DetailPengajuanView';
import { FormInputReturView } from './components/FormInputReturView';
import { InventoryHubView } from './components/InventoryHubView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { SpreadsheetSyncModal } from './components/SpreadsheetSyncModal';
import {
  deleteReturInGas,
  fetchReturFromGas,
  pingGas,
  saveReturToGas,
  updateStatusInGas,
} from './services/gasApi';
import {
  generateReturnId,
  loadGasConfig,
  loadLocalReturItems,
  saveGasConfig,
  saveLocalReturItems,
} from './services/storage';
import {
  AppView,
  FilterKey,
  GasSyncConfig,
  ReturItem,
  StatusLabel,
  formatTimeOnly,
} from './types/retur';

export default function App() {
  const [view, setView] = useState<AppView>('hub');
  const [items, setItems] = useState<ReturItem[]>(() => loadLocalReturItems());
  const [selectedItemId, setSelectedItemId] = useState<string | null>(
    () => loadLocalReturItems()[0]?.id || null
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<FilterKey>('all');
  const [autoOpenScanner, setAutoOpenScanner] = useState(false);

  const [gasConfig, setGasConfig] = useState<GasSyncConfig>(() => loadGasConfig());
  const [syncState, setSyncState] = useState<'synced' | 'syncing' | 'local'>(
    gasConfig.webAppUrl ? 'syncing' : 'local'
  );
  const [isLoading, setIsLoading] = useState(false);
  const [syncModalOpen, setSyncModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const syncFromGas = useCallback(
    async (targetUrl: string, showFeedback = false) => {
      if (!targetUrl) {
        setSyncState('local');
        return;
      }
      setSyncState('syncing');
      setIsLoading(true);
      try {
        const [pingRes, remoteItems] = await Promise.all([
          pingGas(targetUrl),
          fetchReturFromGas(targetUrl),
        ]);
        const nowTime = formatTimeOnly(new Date().toISOString());
        const nextConfig: GasSyncConfig = {
          webAppUrl: targetUrl,
          spreadsheetName: pingRes.spreadsheet || gasConfig.spreadsheetName,
          lastSyncedAt: nowTime,
        };
        setGasConfig(nextConfig);
        saveGasConfig(nextConfig);
        setSyncState('synced');

        if (remoteItems.length > 0) {
          setItems(remoteItems);
          saveLocalReturItems(remoteItems);
          setSelectedItemId((prev) =>
            prev && remoteItems.some((r) => r.id === prev) ? prev : remoteItems[0].id
          );
        } else {
          // Connected to an empty sheet: keep user's sheet clean and show live empty state
          setItems([]);
          saveLocalReturItems([]);
          setSelectedItemId(null);
        }

        if (showFeedback) {
          showToast(`Tersinkron (${remoteItems.length} data retur)`);
        }
      } catch {
        setSyncState('local');
        if (showFeedback) {
          showToast('Tidak dapat menjangkau Spreadsheet · Mode Lokal aktif');
        }
      } finally {
        setIsLoading(false);
      }
    },
    [gasConfig.spreadsheetName, showToast]
  );

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const shortcutAction = params.get('action');
    if (shortcutAction === 'scan') {
      setAutoOpenScanner(true);
      setView('form');
    } else if (shortcutAction === 'new') {
      setView('form');
    }

    if (gasConfig.webAppUrl) {
      syncFromGas(gasConfig.webAppUrl, false);
    }
    // Run once on initial mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectedItem =
    items.find((item) => item.id === selectedItemId) || items[0] || null;

  const handleOpenForm = (openScanner = false) => {
    setAutoOpenScanner(openScanner);
    setView('form');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectItem = (item: ReturItem) => {
    setSelectedItemId(item.id);
    setView('detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmitNewItem = async (
    draft: Omit<ReturItem, 'id' | 'timestamp'>,
    targetStatus: StatusLabel
  ) => {
    const nowIso = new Date().toISOString();
    const nowHm = formatTimeOnly(nowIso);
    const localId = generateReturnId(items);

    const newItem: ReturItem = {
      ...draft,
      id: localId,
      timestamp: nowIso,
      status: targetStatus,
      historyTimes: {
        draft: nowHm,
        diajukan: targetStatus === 'Menunggu MD' ? nowHm : undefined,
      },
    };

    let savedItem = newItem;

    if (gasConfig.webAppUrl) {
      try {
        const res = await saveReturToGas(gasConfig.webAppUrl, newItem);
        savedItem = {
          ...newItem,
          id: res.id || newItem.id,
          fotoLinks: res.fotoLinks.length > 0 ? res.fotoLinks : newItem.fotoLinks,
        };
        setSyncState('synced');
      } catch {
        setSyncState('local');
        showToast(
          targetStatus === 'Draft'
            ? 'Tersimpan lokal (Spreadsheet tidak terjangkau)'
            : 'Diajukan lokal (Spreadsheet tidak terjangkau)'
        );
      }
    }

    const updated = [savedItem, ...items];
    setItems(updated);
    saveLocalReturItems(updated);
    setSelectedItemId(savedItem.id);
    setView('detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });

    showToast(
      targetStatus === 'Draft'
        ? 'Draft pengajuan tersimpan'
        : 'Pengajuan dikirim ke MD'
    );
  };

  const handleUpdateStatus = async (id: string, newStatus: StatusLabel) => {
    const nowHm = formatTimeOnly(new Date().toISOString());
    const updated = items.map((item) => {
      if (item.id !== id) return item;
      return {
        ...item,
        status: newStatus,
        historyTimes: {
          ...item.historyTimes,
          diajukan:
            newStatus === 'Menunggu MD'
              ? nowHm
              : item.historyTimes?.diajukan || formatTimeOnly(item.timestamp),
          disetujui:
            newStatus === 'Disetujui'
              ? nowHm
              : item.historyTimes?.disetujui,
          selesai: newStatus === 'Selesai' ? nowHm : item.historyTimes?.selesai,
        },
      };
    });

    setItems(updated);
    saveLocalReturItems(updated);

    if (gasConfig.webAppUrl) {
      try {
        await updateStatusInGas(gasConfig.webAppUrl, id, newStatus);
        setSyncState('synced');
      } catch {
        setSyncState('local');
      }
    }

    showToast(`Status diperbarui ke ${newStatus}`);
  };

  const handleDeleteItem = async (id: string) => {
    const remaining = items.filter((item) => item.id !== id);
    setItems(remaining);
    saveLocalReturItems(remaining);
    setSelectedItemId(remaining[0]?.id || null);

    if (gasConfig.webAppUrl) {
      try {
        await deleteReturInGas(gasConfig.webAppUrl, id);
        setSyncState('synced');
      } catch {
        setSyncState('local');
      }
    }

    setView('hub');
    showToast('Pengajuan retur dihapus');
  };

  const handleSaveGasUrl = async (url: string) => {
    const nextConfig: GasSyncConfig = {
      ...gasConfig,
      webAppUrl: url,
    };
    setGasConfig(nextConfig);
    saveGasConfig(nextConfig);
    await syncFromGas(url, true);
    setSyncModalOpen(false);
  };

  const navItems: { id: AppView; label: string; icon: string }[] = [
    { id: 'hub', label: 'Hub Retur', icon: 'warehouse' },
    { id: 'dashboard', label: 'Pengajuan', icon: 'assignment_return' },
    { id: 'form', label: 'Tambah Retur', icon: 'add_circle' },
    { id: 'detail', label: 'Riwayat', icon: 'history' },
  ];

  return (
    <div className="min-h-screen bg-light-surface text-light-on-surface font-body">
      <div className="min-h-screen flex flex-col lg:flex-row max-w-[1440px] mx-auto">
        {/* Desktop Sidebar Navigation */}
        <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-light-surface-container-lowest border-r border-light-outline-variant sticky top-0 h-screen p-lg justify-between">
          <div className="flex flex-col gap-xl">
            {/* Brand Lockup */}
            <div className="flex items-center gap-sm">
              <div className="w-10 h-10 rounded-md bg-light-primary text-light-on-primary flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                  warehouse
                </span>
              </div>
              <div className="min-w-0">
                <p className="font-headline text-title-md text-light-on-surface truncate">
                  Action Plan Retur
                </p>
                <p className="font-body text-body-sm text-light-on-surface-variant truncate">
                  Gudang Utama · Toko 012
                </p>
              </div>
            </div>

            {/* Primary Nav */}
            <nav aria-label="Navigasi Utama" className="flex flex-col gap-xs">
              {navItems.map((nav) => {
                const isActive = view === nav.id;
                return (
                  <button
                    key={nav.id}
                    type="button"
                    onClick={() => {
                      if (nav.id === 'form') {
                        handleOpenForm(false);
                      } else {
                        setView(nav.id);
                      }
                    }}
                    className={`w-full min-h-[44px] px-md py-sm rounded-md flex items-center gap-sm font-label text-label-lg transition-colors whitespace-nowrap ${
                      isActive
                        ? 'bg-light-primary-container text-light-on-primary-container'
                        : 'text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface'
                    }`}
                  >
                    <span
                      className={`material-symbols-outlined text-[20px] ${
                        isActive ? 'material-symbols-filled' : ''
                      }`}
                      aria-hidden="true"
                    >
                      {nav.icon}
                    </span>
                    <span>{nav.label}</span>
                  </button>
                );
              })}
            </nav>

            {/* Quick Scan Button */}
            <button
              type="button"
              onClick={() => handleOpenForm(true)}
              className="w-full min-h-[44px] px-md py-sm rounded-md bg-light-primary text-light-on-primary font-label text-label-lg flex items-center justify-center gap-sm shadow-sm hover:opacity-95 active:scale-[0.98] transition-transform"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                qr_code_scanner
              </span>
              <span>Scan Barcode Cepat</span>
            </button>
          </div>

          {/* Sync & Android Install Area */}
          <div className="flex flex-col gap-sm">
            <PWAInstallButton variant="full" />
            <button
              type="button"
              onClick={() => setSyncModalOpen(true)}
              className="w-full text-left rounded-md border border-light-outline-variant bg-light-surface-container-low hover:border-light-primary p-md flex flex-col gap-xs transition-colors"
            >
              <div className="flex items-center justify-between gap-xs">
                <span className="font-label text-label-sm text-light-on-surface">
                  Google Spreadsheet
                </span>
                <span
                  className={`px-sm py-0.5 rounded-full font-label text-label-sm ${
                    syncState === 'synced'
                      ? 'bg-approved-bg text-approved-text'
                      : syncState === 'syncing'
                      ? 'bg-pending-bg text-pending-text'
                      : 'bg-clearance-bg text-clearance-text'
                  }`}
                >
                  {syncState === 'synced'
                    ? 'Sinkron'
                    : syncState === 'syncing'
                    ? 'Menyinkron'
                    : 'Lokal'}
                </span>
              </div>
              <p className="font-body text-body-sm text-light-on-surface-variant truncate">
                {gasConfig.spreadsheetName || 'Kelola koneksi & sinkronisasi'}
              </p>
            </button>
          </div>
        </aside>

        {/* Main Screen Container (Mobile max-w-md centered, Desktop full workspace) */}
        <div className="flex-1 w-full max-w-md lg:max-w-5xl mx-auto bg-light-surface flex flex-col min-h-screen pb-[72px] lg:pb-0">
          {view === 'hub' && (
            <InventoryHubView
              items={items}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              activeFilter={activeFilter}
              onFilterChange={setActiveFilter}
              onSelectItem={handleSelectItem}
              onOpenForm={handleOpenForm}
              onOpenSyncModal={() => setSyncModalOpen(true)}
              syncState={syncState}
              spreadsheetName={gasConfig.spreadsheetName}
              isLoading={isLoading}
            />
          )}

          {view === 'dashboard' && (
            <DashboardView
              items={items}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              activeFilter={activeFilter}
              onFilterChange={setActiveFilter}
              onSelectItem={handleSelectItem}
              onOpenForm={handleOpenForm}
              isLoading={isLoading}
            />
          )}

          {view === 'form' && (
            <FormInputReturView
              onBack={() => setView('hub')}
              onSubmitItem={handleSubmitNewItem}
              webAppUrl={gasConfig.webAppUrl}
              autoOpenScanner={autoOpenScanner}
              onScannerHandled={() => setAutoOpenScanner(false)}
              onShowToast={showToast}
            />
          )}

          {view === 'detail' && (
            <DetailPengajuanView
              item={selectedItem}
              allItems={items}
              onSelectItem={handleSelectItem}
              onBack={() => setView('hub')}
              onUpdateStatus={handleUpdateStatus}
              onDeleteItem={handleDeleteItem}
            />
          )}
        </div>
      </div>

      {/* Mobile Bottom Hub Navigation (hidden on Form view where sticky Submit bar sits) */}
      {view !== 'form' && (
        <nav
          aria-label="Navigasi Inventory Hub"
          className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-light-surface-container-lowest border-t border-light-outline-variant pb-safe"
        >
          <div className="max-w-md mx-auto grid grid-cols-4">
            {navItems.map((nav) => {
              const isActive = view === nav.id;
              return (
                <button
                  key={nav.id}
                  type="button"
                  onClick={() => {
                    if (nav.id === 'form') {
                      handleOpenForm(false);
                    } else {
                      setView(nav.id);
                    }
                  }}
                  className={`min-h-[56px] py-sm flex flex-col items-center justify-center gap-xs transition-colors ${
                    isActive
                      ? 'text-light-primary'
                      : 'text-light-on-surface-variant hover:text-light-primary'
                  }`}
                >
                  <span
                    className={`material-symbols-outlined text-[22px] ${
                      isActive ? 'material-symbols-filled' : ''
                    }`}
                    aria-hidden="true"
                  >
                    {nav.icon}
                  </span>
                  <span className="font-label text-label-sm whitespace-nowrap">
                    {nav.label}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      )}

      {/* Offline Connectivity Indicator */}
      <OfflineIndicator />

      {/* Toast Feedback Banner */}
      {toastMessage && (
        <div
          role="status"
          className="fixed top-[72px] left-1/2 -translate-x-1/2 z-50 px-lg py-sm rounded-full bg-light-on-surface text-light-surface-container-lowest shadow-md flex items-center gap-sm max-w-[90vw]"
        >
          <span
            className="material-symbols-outlined text-[18px] text-approved-accent shrink-0"
            aria-hidden="true"
          >
            check_circle
          </span>
          <span className="font-label text-label-sm truncate">{toastMessage}</span>
        </div>
      )}

      {/* Spreadsheet Sync Settings Modal */}
      <SpreadsheetSyncModal
        open={syncModalOpen}
        onClose={() => setSyncModalOpen(false)}
        webAppUrl={gasConfig.webAppUrl}
        onSaveUrl={handleSaveGasUrl}
        onRefreshData={() => syncFromGas(gasConfig.webAppUrl, true)}
        syncState={syncState}
        spreadsheetName={gasConfig.spreadsheetName}
        lastSyncedAt={gasConfig.lastSyncedAt}
      />
    </div>
  );
}
