import { useEffect, useState } from 'react';
import { toDisplayImageUrl } from '../types/retur';

interface ResilientImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackIcon?: string;
}

export function ResilientImage({
  src,
  alt,
  className = '',
  fallbackIcon = 'inventory_2',
}: ResilientImageProps) {
  const [failed, setFailed] = useState(false);
  const resolvedSrc = src ? toDisplayImageUrl(src) : '';

  useEffect(() => {
    setFailed(false);
  }, [resolvedSrc]);

  if (!resolvedSrc || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex items-center justify-center bg-light-surface-container-low text-light-outline ${className}`}
      >
        <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
          {fallbackIcon}
        </span>
      </div>
    );
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
