import { useOnlineStatus } from '../hooks/useOnlineStatus';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-[76px] lg:bottom-lg left-lg z-40 inline-flex items-center gap-sm px-md py-sm rounded-full bg-clearance-accent text-light-on-primary shadow-md"
    >
      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
        wifi_off
      </span>
      <span className="font-label text-label-sm whitespace-nowrap">
        Mode Offline · Menggunakan data lokal
      </span>
    </div>
  );
}
