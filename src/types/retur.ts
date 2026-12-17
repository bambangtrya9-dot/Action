export type DispositionSlug = 'cuci-gudang' | 'kilo' | 'pemusnahan';

export type DispositionLabel = 'Cuci Gudang' | 'Kilo' | 'Pemusnahan';

export type StatusSlug = 'draft' | 'menunggu' | 'disetujui' | 'selesai';

export type StatusLabel = 'Draft' | 'Menunggu MD' | 'Disetujui' | 'Selesai';

export type UnitType = 'Pcs' | 'Box' | 'Kg';

export type AppView = 'hub' | 'dashboard' | 'form' | 'detail';

export type FilterKey =
  | 'all'
  | 'cuci-gudang'
  | 'kilo'
  | 'pemusnahan'
  | 'draft'
  | 'menunggu'
  | 'disetujui'
  | 'selesai';

export interface MasterProduct {
  sku: string;
  barcode: string;
  nama: string;
  harga: number;
  hargaBeli: number;
  kategori: string;
  subkategori: string;
  imageLink: string;
  defaultSupplier?: string;
  defaultMd?: string;
  defaultUnit?: UnitType;
}

export interface TimelineEntry {
  step: 'draft' | 'diajukan' | 'disetujui' | 'selesai';
  title: string;
  timeLabel: string;
  description: string;
  state: 'done' | 'active' | 'pending';
}

export interface ReturItem {
  id: string;
  timestamp: string;
  sku: string;
  barcode: string;
  nama: string;
  qty: number;
  satuan: UnitType;
  harga: number;
  hargaBeli: number;
  totalNilaiJual: number;
  totalNilaiBeli: number;
  supplier: string;
  md: string;
  mdCategory?: string;
  usulan: DispositionLabel;
  keterangan: string;
  status: StatusLabel;
  catatan: string;
  fotoLinks: string[];
  createdBy?: string;
  approvedBy?: string;
  historyTimes?: {
    draft?: string;
    diajukan?: string;
    disetujui?: string;
    selesai?: string;
  };
}

export interface GasPingResult {
  ok: boolean;
  time?: string;
  spreadsheet?: string | null;
  hasMaster?: boolean;
  hasRetur?: boolean;
  error?: string;
}

export interface GasSyncConfig {
  webAppUrl: string;
  lastSyncedAt?: string;
  spreadsheetName?: string;
}

export const SUPPLIER_OPTIONS = [
  'PT Frisian Flag Indonesia',
  'PT Food Station Tjipinang',
  'CV Sinar Keramik',
  'PT Salim Ivomas Pratama',
  'PT Mayora Indah Tbk',
  'PT Unilever Indonesia Tbk',
  'PT Indofood CBP Sukses Makmur',
  'PT Santos Jaya Abadi',
];

export const MD_OPTIONS = [
  { value: 'Rina', label: 'Rina — Dairy & Minuman', category: 'Dairy' },
  { value: 'Budi', label: 'Budi — Sembako & Beras', category: 'Sembako' },
  { value: 'Dewi', label: 'Dewi — Pecah Belah & Home', category: 'Home' },
  { value: 'Andi', label: 'Andi — Snack & Biskuit', category: 'Snack' },
];

export function dispositionToSlug(usulan: string): DispositionSlug {
  const lower = (usulan || '').toLowerCase();
  if (lower.includes('kilo')) return 'kilo';
  if (lower.includes('musnah') || lower.includes('disposal')) return 'pemusnahan';
  return 'cuci-gudang';
}

export function slugToDispositionLabel(slug: DispositionSlug): DispositionLabel {
  if (slug === 'kilo') return 'Kilo';
  if (slug === 'pemusnahan') return 'Pemusnahan';
  return 'Cuci Gudang';
}

export function dispositionBadgeLabel(usulan: string): string {
  const slug = dispositionToSlug(usulan);
  if (slug === 'kilo') return 'Kiloan';
  if (slug === 'pemusnahan') return 'Pemusnahan';
  return 'Cuci Gudang';
}

export function statusToSlug(status: string): StatusSlug {
  const lower = (status || '').toLowerCase();
  if (lower.includes('selesai')) return 'selesai';
  if (lower.includes('setuju') || lower.includes('approved')) return 'disetujui';
  if (lower.includes('tunggu') || lower.includes('ajukan') || lower.includes('pending')) return 'menunggu';
  return 'draft';
}

export function normalizeStatusLabel(status: string): StatusLabel {
  const slug = statusToSlug(status);
  if (slug === 'selesai') return 'Selesai';
  if (slug === 'disetujui') return 'Disetujui';
  if (slug === 'menunggu') return 'Menunggu MD';
  return 'Draft';
}

export function shortSupplierName(supplier: string): string {
  return supplier
    .replace(/\s+Indonesia$/i, '')
    .replace(/\s+Pratama$/i, '')
    .replace(/\s+Tjipinang$/i, '')
    .replace(/\s+Tbk$/i, '')
    .trim();
}

export function getMdCategory(md: string): string {
  const match = MD_OPTIONS.find((m) => m.value.toLowerCase() === (md || '').toLowerCase());
  return match?.category || 'Umum';
}

export function toDisplayImageUrl(url: string): string {
  if (!url) return '';
  if (url.startsWith('data:image/')) return url;
  const driveFileMatch = url.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (driveFileMatch?.[1]) {
    return `https://drive.google.com/thumbnail?id=${driveFileMatch[1]}&sz=w1000`;
  }
  const driveOpenMatch = url.match(/drive\.google\.com\/(?:open|uc)\?.*[?&]?id=([a-zA-Z0-9_-]+)/);
  if (driveOpenMatch?.[1]) {
    return `https://drive.google.com/thumbnail?id=${driveOpenMatch[1]}&sz=w1000`;
  }
  return url;
}

export function formatRupiah(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return 'Rp ' + safe.toLocaleString('id-ID');
}

export function formatTanggalId(timestamp: string): string {
  if (!timestamp) return '-';
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return timestamp;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const day = date.getDate();
  const month = months[date.getMonth()];
  const year = date.getFullYear();
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${day} ${month} ${year}, ${hh}:${mm}`;
}

export function formatTimeOnly(timestamp?: string): string {
  if (!timestamp) return '--:--';
  if (/^\d{2}:\d{2}$/.test(timestamp)) return timestamp;
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return timestamp;
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

export function buildStatusTimeline(item: ReturItem): TimelineEntry[] {
  const slug = statusToSlug(item.status);
  const draftTime = item.historyTimes?.draft || formatTimeOnly(item.timestamp);
  const diajukanTime = item.historyTimes?.diajukan || formatTimeOnly(item.timestamp);
  const disetujuiTime = item.historyTimes?.disetujui || '11:40';
  const selesaiTime = item.historyTimes?.selesai || '';

  const dispositionSlug = dispositionToSlug(item.usulan);
  const execInstruction =
    dispositionSlug === 'cuci-gudang'
      ? 'Pindahkan stok ke rak Cuci Gudang dan tempel label diskon'
      : dispositionSlug === 'kilo'
      ? 'Timbang ulang curah di area sortir dan buat label harga per Kg'
      : 'Lakukan berita acara pemusnahan dengan saksi Store Manager';

  return [
    {
      step: 'draft',
      title: 'Draft',
      timeLabel: draftTime,
      description: `Dibuat oleh ${item.createdBy || 'Andra (Staff Gudang)'}`,
      state: slug === 'draft' ? 'active' : 'done',
    },
    {
      step: 'diajukan',
      title: 'Diajukan',
      timeLabel: slug === 'draft' ? 'Belum diajukan' : diajukanTime,
      description: `Dikirim ke MD ${item.md} untuk peninjauan`,
      state: slug === 'draft' ? 'pending' : slug === 'menunggu' ? 'active' : 'done',
    },
    {
      step: 'disetujui',
      title: 'Disetujui MD / Manager',
      timeLabel:
        slug === 'disetujui' || slug === 'selesai'
          ? disetujuiTime
          : slug === 'menunggu'
          ? 'Menunggu Tinjauan'
          : 'Menunggu',
      description:
        slug === 'disetujui' || slug === 'selesai'
          ? `Disetujui oleh ${item.approvedBy || `${item.md} (MD) & Hendra (Store Mgr)`}`
          : `Menunggu persetujuan MD ${item.md} & Store Manager`,
      state:
        slug === 'disetujui' || slug === 'selesai'
          ? 'done'
          : slug === 'menunggu'
          ? 'pending'
          : 'pending',
    },
    {
      step: 'selesai',
      title: 'Selesai',
      timeLabel:
        slug === 'selesai'
          ? selesaiTime || 'Tereksekusi'
          : slug === 'disetujui'
          ? 'Menunggu Eksekusi'
          : 'Belum Aktif',
      description: execInstruction,
      state: slug === 'selesai' ? 'done' : slug === 'disetujui' ? 'active' : 'pending',
    },
  ];
}
