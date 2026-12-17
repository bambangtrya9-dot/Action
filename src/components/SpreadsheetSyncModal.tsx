import { useEffect, useState } from 'react';
import { pingGas, setupGasSheets } from '../services/gasApi';
import { DEFAULT_GAS_WEBAPP_URL } from '../services/storage';
import { GasPingResult } from '../types/retur';

interface SpreadsheetSyncModalProps {
  open: boolean;
  onClose: () => void;
  webAppUrl: string;
  onSaveUrl: (url: string) => Promise<void>;
  onRefreshData: () => Promise<void>;
  syncState: 'synced' | 'syncing' | 'local';
  spreadsheetName?: string;
  lastSyncedAt?: string;
}

export function SpreadsheetSyncModal({
  open,
  onClose,
  webAppUrl,
  onSaveUrl,
  onRefreshData,
  syncState,
  spreadsheetName,
  lastSyncedAt,
}: SpreadsheetSyncModalProps) {
  const [draftUrl, setDraftUrl] = useState(webAppUrl);
  const [busy, setBusy] = useState<'ping' | 'setup' | 'sync' | 'save' | null>(null);
  const [pingResult, setPingResult] = useState<GasPingResult | null>(null);
  const [setupMessages, setSetupMessages] = useState<string[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setDraftUrl(webAppUrl);
      setErrorMsg(null);
      setSetupMessages([]);
    }
  }, [open, webAppUrl]);

  if (!open) return null;

  const targetUrl = draftUrl.trim();

  const handlePing = async () => {
    if (!targetUrl) {
      setErrorMsg('URL Web App Google Apps Script belum diisi.');
      return;
    }
    setBusy('ping');
    setErrorMsg(null);
    setSetupMessages([]);
    try {
      const res = await pingGas(targetUrl);
      setPingResult(res);
      if (!res.ok) {
        setErrorMsg(res.error || 'Ping gagal.');
      }
    } catch (err) {
      setPingResult(null);
      setErrorMsg(err instanceof Error ? err.message : 'Gagal terhubung ke Web App.');
    } finally {
      setBusy(null);
    }
  };

  const handleSetup = async () => {
    if (!targetUrl) {
      setErrorMsg('URL Web App Google Apps Script belum diisi.');
      return;
    }
    setBusy('setup');
    setErrorMsg(null);
    try {
      const msgs = await setupGasSheets(targetUrl);
      setSetupMessages(msgs);
      await handlePing();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Setup sheet gagal.');
    } finally {
      setBusy(null);
    }
  };

  const handleSaveAndSync = async () => {
    setBusy('save');
    setErrorMsg(null);
    try {
      await onSaveUrl(targetUrl);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menyinkronkan data.');
    } finally {
      setBusy(null);
    }
  };

  const handleRefresh = async () => {
    setBusy('sync');
    setErrorMsg(null);
    try {
      await onRefreshData();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal mengambil data terbaru.');
    } finally {
      setBusy(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-light-on-surface/70 flex items-end sm:items-center justify-center p-0 sm:p-lg"
      role="dialog"
      aria-modal="true"
      aria-label="Koneksi Google Spreadsheet"
    >
      <div className="w-full max-w-md bg-light-surface-container-lowest rounded-t-lg sm:rounded-lg border border-light-outline-variant shadow-xl flex flex-col max-h-[90vh] overflow-hidden">
        <div className="flex items-center justify-between gap-sm px-lg py-md border-b border-light-outline-variant">
          <div className="flex items-center gap-sm">
            <span className="material-symbols-outlined text-[22px] text-light-primary" aria-hidden="true">
              cloud_sync
            </span>
            <div>
              <h2 className="font-title text-title-md text-light-on-surface">
                Sinkronisasi Spreadsheet
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Google Apps Script · MasterBarang &amp; Retur
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog sinkronisasi"
            className="w-[44px] h-[44px] rounded-md bg-light-surface-container-low text-light-on-surface flex items-center justify-center hover:bg-light-surface-container"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        <div className="p-lg flex flex-col gap-md overflow-y-auto">
          {/* Current Status Card */}
          <div className="rounded-md border border-light-outline-variant bg-light-surface-container-low p-md flex items-center justify-between gap-sm">
            <div className="min-w-0">
              <p className="font-label text-label-sm text-light-on-surface-variant">
                Status Saat Ini
              </p>
              <p className="font-title text-title-sm text-light-on-surface truncate">
                {syncState === 'synced'
                  ? spreadsheetName || 'Terhubung ke Google Sheets'
                  : syncState === 'syncing'
                  ? 'Sedang menyinkronkan...'
                  : 'Mode Penyimpanan Lokal'}
              </p>
              {lastSyncedAt && (
                <p className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                  Sinkron: {lastSyncedAt}
                </p>
              )}
            </div>
            <span
              className={`px-sm py-xs rounded-full font-label text-label-sm shrink-0 ${
                syncState === 'synced'
                  ? 'bg-approved-bg text-approved-text'
                  : 'bg-clearance-bg text-clearance-text'
              }`}
            >
              {syncState === 'synced' ? 'Aktif' : 'Lokal'}
            </span>
          </div>

          {/* Web App URL Input */}
          <label className="flex flex-col gap-xs">
            <span className="font-label text-label-sm text-light-on-surface">
              URL Web App Google Apps Script
            </span>
            <input
              type="url"
              value={draftUrl}
              onChange={(e) => setDraftUrl(e.target.value)}
              placeholder="https://script.google.com/macros/s/.../exec"
              className="w-full min-h-[44px] px-md py-sm rounded-md bg-light-surface-container-lowest border border-light-outline-variant font-mono text-mono-sm text-light-on-surface placeholder:text-light-outline focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
            />
            {draftUrl !== DEFAULT_GAS_WEBAPP_URL && (
              <button
                type="button"
                onClick={() => setDraftUrl(DEFAULT_GAS_WEBAPP_URL)}
                className="self-start font-label text-label-sm text-light-primary hover:underline"
              >
                Gunakan URL bawaan
              </button>
            )}
          </label>

          {/* Diagnostic Result */}
          {pingResult?.ok && (
            <div className="rounded-md bg-approved-bg text-approved-text p-md flex flex-col gap-xs">
              <div className="flex items-center gap-xs font-title text-title-sm">
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  check_circle
                </span>
                <span>Koneksi Berhasil</span>
              </div>
              <p className="font-body text-body-sm">
                Spreadsheet: <strong>{pingResult.spreadsheet || 'Aktif'}</strong>
              </p>
              <p className="font-body text-body-sm">
                Sheet MasterBarang: {pingResult.hasMaster ? 'Tersedia' : 'Belum ada'} ·
                Action Plan Retur: {pingResult.hasRetur ? 'Tersedia' : 'Belum ada'}
              </p>
            </div>
          )}

          {setupMessages.length > 0 && (
            <div className="rounded-md bg-light-primary-container text-light-on-primary-container p-md flex flex-col gap-xs">
              {setupMessages.map((msg, i) => (
                <p key={i} className="font-body text-body-sm">
                  {msg}
                </p>
              ))}
            </div>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="rounded-md bg-disposal-bg text-disposal-text p-md font-body text-body-sm"
            >
              {errorMsg}
            </div>
          )}

          {/* Action Buttons */}
          <div className="grid grid-cols-2 gap-sm">
            <button
              type="button"
              disabled={busy !== null}
              onClick={handlePing}
              className="min-h-[44px] px-md rounded-md border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-label text-label-sm hover:bg-light-surface-container-low disabled:opacity-60"
            >
              {busy === 'ping' ? 'Mengecek...' : 'Test Koneksi'}
            </button>

            <button
              type="button"
              disabled={busy !== null}
              onClick={handleSetup}
              className="min-h-[44px] px-md rounded-md border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-label text-label-sm hover:bg-light-surface-container-low disabled:opacity-60"
            >
              {busy === 'setup' ? 'Menyiapkan...' : 'Setup Sheet'}
            </button>
          </div>

          <div className="grid grid-cols-2 gap-sm">
            <button
              type="button"
              disabled={busy !== null}
              onClick={handleRefresh}
              className="min-h-[48px] px-md rounded-md bg-light-primary-container text-light-on-primary-container font-label text-label-lg hover:brightness-95 disabled:opacity-60"
            >
              {busy === 'sync' ? 'Menarik...' : 'Muat Ulang Data'}
            </button>

            <button
              type="button"
              disabled={busy !== null}
              onClick={handleSaveAndSync}
              className="min-h-[48px] px-md rounded-md bg-light-primary text-light-on-primary font-label text-label-lg hover:opacity-95 disabled:opacity-60"
            >
              {busy === 'save' ? 'Menyimpan...' : 'Simpan & Sinkron'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
