import {
  ReturItem,
  formatRupiah,
  shortSupplierName,
} from '../types/retur';
import { ResilientImage } from './ResilientImage';
import { DispositionBadge, StatusBadge } from './StatusBadges';

interface ReturnCardProps {
  item: ReturItem;
  onSelect: (item: ReturItem) => void;
}

export function ReturnCard({ item, onSelect }: ReturnCardProps) {
  const thumb = item.fotoLinks[0];
  const displaySku = item.sku || item.barcode || item.id;

  return (
    <button
      type="button"
      onClick={() => onSelect(item)}
      className="w-full text-left block bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-md hover:border-light-primary active:scale-[0.99] transition-all duration-100 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
    >
      <div className="flex items-start gap-md">
        <ResilientImage
          src={thumb}
          alt={`Foto ${item.nama}`}
          className="w-16 h-16 rounded-[8px] object-cover shrink-0 border border-light-surface-container bg-light-surface-container-low"
        />
        <div className="flex-1 min-w-0 flex flex-col gap-xs">
          <div className="flex items-center justify-between gap-sm">
            <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums truncate">
              {displaySku}
            </span>
            <StatusBadge status={item.status} />
          </div>

          <h3 className="font-title text-title-sm text-light-on-surface line-clamp-2">
            {item.nama || 'Produk Tanpa Nama'}
          </h3>

          <div className="flex flex-wrap items-center gap-xs">
            <span className="font-mono text-mono-sm text-light-on-surface tabular-nums">
              {item.qty} {item.satuan}
            </span>
            <span className="text-light-outline" aria-hidden="true">
              ·
            </span>
            <span className="font-body text-body-sm text-light-on-surface-variant truncate">
              {shortSupplierName(item.supplier) || 'Supplier belum diisi'}
            </span>
            {item.totalNilaiJual > 0 && (
              <>
                <span className="text-light-outline" aria-hidden="true">
                  ·
                </span>
                <span className="font-mono text-mono-sm text-light-primary tabular-nums">
                  {formatRupiah(item.totalNilaiJual)}
                </span>
              </>
            )}
          </div>

          <div className="flex items-center justify-between gap-sm pt-xs">
            <span className="font-label text-label-sm px-sm py-xs rounded-sm bg-light-surface-container-low text-light-on-surface-variant truncate">
              MD: {item.md || '-'}
            </span>
            <DispositionBadge usulan={item.usulan} />
          </div>
        </div>
      </div>
    </button>
  );
}
