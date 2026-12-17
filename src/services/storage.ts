import { INITIAL_RETUR_ITEMS } from '../data/seedData';
import { GasSyncConfig, ReturItem } from '../types/retur';

const STORAGE_ITEMS_KEY = 'action_plan_retur_items_v1';
const STORAGE_GAS_CONFIG_KEY = 'action_plan_retur_gas_config_v1';

export const DEFAULT_GAS_WEBAPP_URL =
  'https://script.google.com/macros/s/AKfycbyFrNXlgxdfxS6OSG5oz4zlJnSDHq1owG3qRexudrL_26nGJlk9Q8M0uY-gh-3V4sOnRw/exec';

export function loadLocalReturItems(): ReturItem[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_ITEMS_KEY);
    if (!raw) return INITIAL_RETUR_ITEMS;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed as ReturItem[];
    }
    return INITIAL_RETUR_ITEMS;
  } catch {
    return INITIAL_RETUR_ITEMS;
  }
}

export function saveLocalReturItems(items: ReturItem[]): void {
  try {
    window.localStorage.setItem(STORAGE_ITEMS_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadGasConfig(): GasSyncConfig {
  const envUrl =
    (import.meta.env?.VITE_GAS_WEBAPP_URL as string | undefined)?.trim() ||
    DEFAULT_GAS_WEBAPP_URL;
  try {
    const raw = window.localStorage.getItem(STORAGE_GAS_CONFIG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as GasSyncConfig;
      return {
        webAppUrl: parsed.webAppUrl || envUrl,
        lastSyncedAt: parsed.lastSyncedAt,
        spreadsheetName: parsed.spreadsheetName,
      };
    }
  } catch {
    // Ignore parse error
  }
  return { webAppUrl: envUrl };
}

export function saveGasConfig(config: GasSyncConfig): void {
  try {
    window.localStorage.setItem(STORAGE_GAS_CONFIG_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage errors
  }
}

export function compressImageFile(file: File, maxDimension = 1024, quality = 0.78): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format gambar tidak valid.'));
      img.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function generateReturnId(existing: ReturItem[]): string {
  const year = new Date().getFullYear();
  let maxNum = 842;
  existing.forEach((item) => {
    const match = item.id.match(/RET-\d{4}-(\d+)/);
    if (match?.[1]) {
      const num = parseInt(match[1], 10);
      if (!Number.isNaN(num) && num > maxNum) {
        maxNum = num;
      }
    }
  });
  return `RET-${year}-${String(maxNum + 1).padStart(4, '0')}`;
}
