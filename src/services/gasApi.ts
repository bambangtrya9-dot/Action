import {
  GasPingResult,
  MasterProduct,
  ReturItem,
  StatusLabel,
  UnitType,
  dispositionToSlug,
  getMdCategory,
  normalizeStatusLabel,
  slugToDispositionLabel,
} from '../types/retur';

interface GasResponse<T = unknown> {
  ok: boolean;
  error?: string;
  items?: T[];
  id?: string;
  fotoLinks?: string[];
  messages?: string[];
  status?: string;
  time?: string;
  spreadsheet?: string | null;
  hasMaster?: boolean;
  hasRetur?: boolean;
}

function jsonpRequest<T>(url: string, timeoutMs = 15000): Promise<T> {
  return new Promise((resolve, reject) => {
    const cbName = `__gas_cb_${Date.now()}_${Math.floor(Math.random() * 100000)}`;
    const script = document.createElement('script');
    const sep = url.includes('?') ? '&' : '?';
    const fullUrl = `${url}${sep}callback=${cbName}`;

    let settled = false;
    const timer = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(new Error('Waktu tunggu koneksi Google Apps Script habis.'));
    }, timeoutMs);

    const cleanup = () => {
      window.clearTimeout(timer);
      if (script.parentNode) {
        script.parentNode.removeChild(script);
      }
      delete (window as unknown as Record<string, unknown>)[cbName];
    };

    (window as unknown as Record<string, (data: T) => void>)[cbName] = (data: T) => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(data);
    };

    script.onerror = () => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(new Error('Gagal menghubungi Web App Google Apps Script.'));
    };

    script.src = fullUrl;
    document.head.appendChild(script);
  });
}

async function gasGet<T extends GasResponse<any>>(
  webAppUrl: string,
  params: Record<string, string | number | undefined>
): Promise<T> {
  const url = new URL(webAppUrl);
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== '') {
      url.searchParams.set(k, String(v));
    }
  });

  try {
    const res = await fetch(url.toString(), {
      method: 'GET',
      redirect: 'follow',
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return (await res.json()) as T;
  } catch {
    return jsonpRequest<T>(url.toString());
  }
}

async function gasPost<T extends GasResponse<any>>(
  webAppUrl: string,
  payload: Record<string, unknown>
): Promise<T> {
  const res = await fetch(webAppUrl, {
    method: 'POST',
    redirect: 'follow',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  const data = (await res.json()) as T;
  if (!data.ok) {
    throw new Error(data.error || 'Permintaan ke Google Apps Script gagal.');
  }
  return data;
}

export async function pingGas(webAppUrl: string): Promise<GasPingResult> {
  const data = await gasGet<GasResponse>(webAppUrl, { action: 'ping' });
  return {
    ok: Boolean(data.ok),
    time: data.time,
    spreadsheet: data.spreadsheet ?? null,
    hasMaster: Boolean(data.hasMaster),
    hasRetur: Boolean(data.hasRetur),
    error: data.error,
  };
}

export async function setupGasSheets(webAppUrl: string): Promise<string[]> {
  const data = await gasGet<GasResponse>(webAppUrl, { action: 'setup' });
  if (!data.ok) {
    throw new Error(data.error || 'Setup sheet gagal.');
  }
  return data.messages || [];
}

export async function searchMasterGas(
  webAppUrl: string,
  query: string,
  limit = 15
): Promise<MasterProduct[]> {
  const data = await gasGet<GasResponse<MasterProduct>>(webAppUrl, {
    action: 'searchMaster',
    q: query,
    limit,
  });
  if (!data.ok) {
    throw new Error(data.error || 'Gagal mencari MasterBarang.');
  }
  return (data.items || []).map((item) => ({
    sku: String(item.sku || ''),
    barcode: String(item.barcode || ''),
    nama: String(item.nama || ''),
    harga: Number(item.harga) || 0,
    hargaBeli: Number(item.hargaBeli) || 0,
    kategori: String(item.kategori || ''),
    subkategori: String(item.subkategori || ''),
    imageLink: String(item.imageLink || ''),
  }));
}

export async function fetchReturFromGas(webAppUrl: string): Promise<ReturItem[]> {
  const data = await gasGet<GasResponse<Record<string, unknown>>>(webAppUrl, {
    action: 'getRetur',
  });
  if (!data.ok) {
    throw new Error(data.error || 'Gagal mengambil data Action Plan Retur.');
  }
  return (data.items || []).map((raw) => {
    const satuanRaw = String(raw.satuan || 'Pcs');
    const satuan: UnitType =
      satuanRaw === 'Box' || satuanRaw === 'Kg' ? satuanRaw : 'Pcs';
    const md = String(raw.md || 'Rina');
    const qty = Number(raw.qty) || 0;
    const harga = Number(raw.harga) || 0;
    const hargaBeli = Number(raw.hargaBeli) || 0;

    return {
      id: String(raw.id || ''),
      timestamp: String(raw.timestamp || new Date().toISOString()),
      sku: String(raw.sku || ''),
      barcode: String(raw.barcode || ''),
      nama: String(raw.nama || ''),
      qty,
      satuan,
      harga,
      hargaBeli,
      totalNilaiJual: Number(raw.totalNilaiJual) || qty * harga,
      totalNilaiBeli: Number(raw.totalNilaiBeli) || qty * hargaBeli,
      supplier: String(raw.supplier || ''),
      md,
      mdCategory: getMdCategory(md),
      usulan: slugToDispositionLabel(dispositionToSlug(String(raw.usulan || ''))),
      keterangan: String(raw.keterangan || ''),
      status: normalizeStatusLabel(String(raw.status || 'Draft')),
      catatan: String(raw.catatan || ''),
      fotoLinks: Array.isArray(raw.fotoLinks)
        ? raw.fotoLinks.map((x) => String(x)).filter(Boolean)
        : [],
    };
  });
}

export async function saveReturToGas(
  webAppUrl: string,
  item: ReturItem
): Promise<{ id: string; fotoLinks: string[] }> {
  const base64Fotos = item.fotoLinks.filter((u) => u.startsWith('data:image/'));
  const externalLinks = item.fotoLinks.filter((u) => !u.startsWith('data:image/'));

  const payload = {
    action: 'saveRetur',
    data: {
      id: item.id,
      sku: item.sku,
      barcode: item.barcode,
      nama: item.nama,
      qty: item.qty,
      satuan: item.satuan,
      harga: item.harga,
      hargaBeli: item.hargaBeli,
      supplier: item.supplier,
      md: item.md,
      usulan: item.usulan,
      keterangan: item.keterangan,
      status: item.status,
      catatan: item.catatan,
      fotoBase64: base64Fotos.length > 0 ? base64Fotos : undefined,
      fotoLinks: base64Fotos.length === 0 ? externalLinks : undefined,
    },
  };

  const res = await gasPost<GasResponse>(webAppUrl, payload);
  const uploaded = res.fotoLinks || [];
  const mergedLinks =
    base64Fotos.length > 0 ? [...externalLinks, ...uploaded] : uploaded.length > 0 ? uploaded : item.fotoLinks;

  return {
    id: res.id || item.id,
    fotoLinks: mergedLinks,
  };
}

export async function updateStatusInGas(
  webAppUrl: string,
  id: string,
  status: StatusLabel
): Promise<void> {
  await gasPost<GasResponse>(webAppUrl, {
    action: 'updateStatus',
    id,
    status,
  });
}

export async function deleteReturInGas(webAppUrl: string, id: string): Promise<void> {
  await gasPost<GasResponse>(webAppUrl, {
    action: 'deleteRetur',
    id,
  });
}
