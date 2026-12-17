import {
  dispositionBadgeLabel,
  dispositionToSlug,
  statusToSlug,
} from '../types/retur';

interface StatusBadgeProps {
  status: string;
  size?: 'sm' | 'md';
}

export function StatusBadge({ status, size = 'sm' }: StatusBadgeProps) {
  const slug = statusToSlug(status);
  const padding = size === 'md' ? 'px-md py-xs' : 'px-sm py-xs';
  const iconSize = size === 'md' ? 'text-[15px]' : 'text-[13px]';

  if (slug === 'selesai') {
    return (
      <span
        role="status"
        className={`inline-flex items-center gap-xs ${padding} rounded-full bg-approved-bg text-approved-text shrink-0`}
      >
        <span className={`material-symbols-outlined ${iconSize}`} aria-hidden="true">
          verified
        </span>
        <span className="font-label text-label-sm whitespace-nowrap">Selesai</span>
      </span>
    );
  }

  if (slug === 'disetujui') {
    return (
      <span
        role="status"
        className={`inline-flex items-center gap-xs ${padding} rounded-full bg-approved-bg text-approved-text shrink-0`}
      >
        <span className={`material-symbols-outlined ${iconSize}`} aria-hidden="true">
          check_circle
        </span>
        <span className="font-label text-label-sm whitespace-nowrap">Disetujui</span>
      </span>
    );
  }

  if (slug === 'menunggu') {
    return (
      <span
        role="status"
        className={`inline-flex items-center gap-xs ${padding} rounded-full bg-pending-bg text-pending-text shrink-0`}
      >
        <span className={`material-symbols-outlined ${iconSize}`} aria-hidden="true">
          schedule
        </span>
        <span className="font-label text-label-sm whitespace-nowrap">Menunggu MD</span>
      </span>
    );
  }

  return (
    <span
      role="status"
      className={`inline-flex items-center gap-xs ${padding} rounded-full bg-draft-bg text-draft-text shrink-0`}
    >
      <span className={`material-symbols-outlined ${iconSize}`} aria-hidden="true">
        edit_note
      </span>
      <span className="font-label text-label-sm whitespace-nowrap">Draft</span>
    </span>
  );
}

interface DispositionBadgeProps {
  usulan: string;
  size?: 'sm' | 'md';
  useExactLabel?: boolean;
}

export function DispositionBadge({
  usulan,
  size = 'sm',
  useExactLabel = false,
}: DispositionBadgeProps) {
  const slug = dispositionToSlug(usulan);
  const padding = size === 'md' ? 'px-md py-xs' : 'px-sm py-xs';
  const iconSize = size === 'md' ? 'text-[15px]' : 'text-[13px]';
  const label = useExactLabel ? usulan : dispositionBadgeLabel(usulan);

  if (slug === 'kilo') {
    return (
      <span
        role="status"
        className={`inline-flex items-center gap-xs ${padding} rounded-[8px] bg-bulk-bg text-bulk-text shrink-0`}
      >
        <span className={`material-symbols-outlined ${iconSize}`} aria-hidden="true">
          scale
        </span>
        <span className="font-label text-label-sm whitespace-nowrap">{label}</span>
      </span>
    );
  }

  if (slug === 'pemusnahan') {
    return (
      <span
        role="status"
        className={`inline-flex items-center gap-xs ${padding} rounded-[8px] bg-disposal-bg text-disposal-text shrink-0`}
      >
        <span className={`material-symbols-outlined ${iconSize}`} aria-hidden="true">
          delete_forever
        </span>
        <span className="font-label text-label-sm whitespace-nowrap">{label}</span>
      </span>
    );
  }

  return (
    <span
      role="status"
      className={`inline-flex items-center gap-xs ${padding} rounded-[8px] bg-clearance-bg text-clearance-text shrink-0`}
    >
      <span className={`material-symbols-outlined ${iconSize}`} aria-hidden="true">
        sell
      </span>
      <span className="font-label text-label-sm whitespace-nowrap">{label}</span>
    </span>
  );
}
