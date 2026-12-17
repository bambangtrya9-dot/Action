import { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'full';
}

export function PWAInstallButton({ variant = 'compact' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      {variant === 'full' ? (
        <button
          type="button"
          onClick={handleClick}
          className="w-full min-h-[44px] px-md py-sm rounded-md border border-light-primary/30 bg-light-primary-container/60 text-light-on-primary-container font-label text-label-sm flex items-center justify-center gap-xs hover:bg-light-primary-container active:scale-[0.98] transition-all whitespace-nowrap"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            install_mobile
          </span>
          <span>Pasang Aplikasi Android</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          aria-label="Pasang Aplikasi Android"
          title="Pasang sebagai Aplikasi Android"
          className="inline-flex items-center justify-center w-[44px] h-[44px] rounded-md border border-light-outline-variant bg-light-surface-container-low text-light-on-surface shrink-0 hover:border-light-primary hover:text-light-primary active:scale-[0.96] transition-all duration-100 ease-out"
        >
          <span className="material-symbols-outlined text-[21px]" aria-hidden="true">
            install_mobile
          </span>
        </button>
      )}

      {showGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Cara Pasang Aplikasi di HP"
          onClick={() => setShowGuide(false)}
          className="fixed inset-0 z-50 bg-light-on-surface/70 flex items-end sm:items-center justify-center p-0 sm:p-lg"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-light-surface-container-lowest rounded-t-lg sm:rounded-lg border border-light-outline-variant shadow-xl p-lg flex flex-col gap-md"
          >
            <div className="flex items-center justify-between gap-sm">
              <div className="flex items-center gap-sm">
                <div className="w-10 h-10 rounded-md bg-light-primary text-light-on-primary flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                    install_mobile
                  </span>
                </div>
                <div>
                  <h3 className="font-title text-title-md text-light-on-surface">
                    {isIOS ? 'Pasang di iPhone / iPad' : 'Pasang Aplikasi Android'}
                  </h3>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    Retur Hub · Mode Layar Penuh &amp; Offline
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Tutup panduan"
                onClick={() => setShowGuide(false)}
                className="w-[44px] h-[44px] rounded-md bg-light-surface-container-low text-light-on-surface flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  close
                </span>
              </button>
            </div>

            {isIOS ? (
              <ol className="flex flex-col gap-sm font-body text-body-md text-light-on-surface-variant">
                <li className="flex items-start gap-sm">
                  <span className="w-6 h-6 rounded-full bg-light-primary-container text-light-on-primary-container font-label text-label-sm flex items-center justify-center shrink-0">
                    1
                  </span>
                  <span>
                    Buka aplikasi ini di browser <strong>Safari</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-sm">
                  <span className="w-6 h-6 rounded-full bg-light-primary-container text-light-on-primary-container font-label text-label-sm flex items-center justify-center shrink-0">
                    2
                  </span>
                  <span>
                    Ketuk ikon <strong>Bagikan (Share)</strong> di bilah bawah Safari.
                  </span>
                </li>
                <li className="flex items-start gap-sm">
                  <span className="w-6 h-6 rounded-full bg-light-primary-container text-light-on-primary-container font-label text-label-sm flex items-center justify-center shrink-0">
                    3
                  </span>
                  <span>
                    Pilih <strong>Tambahkan ke Layar Utama (Add to Home Screen)</strong> lalu ketuk <strong>Tambah</strong>.
                  </span>
                </li>
              </ol>
            ) : (
              <ol className="flex flex-col gap-sm font-body text-body-md text-light-on-surface-variant">
                <li className="flex items-start gap-sm">
                  <span className="w-6 h-6 rounded-full bg-light-primary-container text-light-on-primary-container font-label text-label-sm flex items-center justify-center shrink-0">
                    1
                  </span>
                  <span>
                    Buka URL aplikasi ini langsung di <strong>Google Chrome</strong> di HP Android Anda (bukan di dalam jendela preview).
                  </span>
                </li>
                <li className="flex items-start gap-sm">
                  <span className="w-6 h-6 rounded-full bg-light-primary-container text-light-on-primary-container font-label text-label-sm flex items-center justify-center shrink-0">
                    2
                  </span>
                  <span>
                    Ketuk ikon menu titik tiga <strong>(&#8942;)</strong> di pojok kanan atas Chrome.
                  </span>
                </li>
                <li className="flex items-start gap-sm">
                  <span className="w-6 h-6 rounded-full bg-light-primary-container text-light-on-primary-container font-label text-label-sm flex items-center justify-center shrink-0">
                    3
                  </span>
                  <span>
                    Pilih <strong>Instal aplikasi (Install app)</strong> atau <strong>Tambahkan ke layar utama</strong> — ikon <strong>Retur Hub</strong> akan muncul di laci aplikasi Android Anda.
                  </span>
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full min-h-[44px] rounded-md bg-light-primary text-light-on-primary font-label text-label-lg"
            >
              Mengerti
            </button>
          </div>
        </div>
      )}
    </>
  );
}
