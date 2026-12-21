import { useEffect, useState } from 'react';
import { StudioPhotoKind } from '../types/app';
import { BrandMark } from './BrandMark';

interface ProductPhotoProps {
  src: string | null;
  kind: StudioPhotoKind;
  alt: string;
  className?: string;
  imgClassName?: string;
  style?: React.CSSProperties;
  priority?: boolean;
  width?: number;
  height?: number;
}

function getWebpSibling(src: string | null): string | null {
  if (!src) return null;
  if (src.startsWith('/assets/aistudio/') && src.endsWith('.jpg')) {
    return src.slice(0, -4) + '.webp';
  }
  return null;
}

export function ProductPhoto({
  src,
  kind,
  alt,
  className = '',
  imgClassName = 'h-full w-full object-cover',
  style,
  priority = false,
  width = 1280,
  height = 800,
}: ProductPhotoProps) {
  const [resolvedSrc, setResolvedSrc] = useState<string | null>(src);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
    if (src) {
      setResolvedSrc(src);
      return;
    }

    let cancelled = false;
    import('../scene/renderSnapshots')
      .then((mod) => mod.getBetaevoStudioSnapshots())
      .then((shots) => {
        if (!cancelled) {
          setResolvedSrc(shots[kind]);
        }
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });

    return () => {
      cancelled = true;
    };
  }, [src, kind]);

  if (failed || !resolvedSrc) {
    return (
      <div
        className={`flex h-full w-full flex-col items-center justify-center bg-[#080B12] p-6 text-center ${className}`}
      >
        <BrandMark className="h-8 w-auto text-[#F5EFE3]/25" />
      </div>
    );
  }

  const webpSrc = getWebpSibling(resolvedSrc);
  const imgElement = (
    <img
      src={resolvedSrc}
      alt={alt}
      width={width}
      height={height}
      loading={priority ? 'eager' : 'lazy'}
      decoding={priority ? 'sync' : 'async'}
      fetchPriority={priority ? 'high' : 'auto'}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${imgClassName} ${className}`}
      style={style}
    />
  );

  if (webpSrc) {
    return (
      <picture className="block h-full w-full">
        <source srcSet={webpSrc} type="image/webp" />
        {imgElement}
      </picture>
    );
  }

  return imgElement;
}
