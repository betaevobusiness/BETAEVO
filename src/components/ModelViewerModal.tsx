import { lazy, Suspense, useEffect } from 'react';
import { X } from 'lucide-react';
import { OPEN_CASE_PHOTO_URL } from '../data/product';

const Betaevo3DViewer = lazy(() =>
  import('./Betaevo3DViewer').then((m) => ({ default: m.Betaevo3DViewer })),
);

interface ModelViewerModalProps {
  open: boolean;
  onClose: () => void;
}

/**
 * Full-screen interactive 3D viewer modal mounted strictly on user demand.
 * Unmounts the Three.js scene completely on close so GPU/WebGL resources are disposed immediately.
 */
export function ModelViewerModal({ open, onClose }: ModelViewerModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="model-viewer-modal-title"
    >
      {/* Solid dark scrim without backdrop-blur to avoid compositing issues over WebGL */}
      <div
        className="absolute inset-0 bg-[#05070D]/95"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="dark-surface-lock relative z-10 flex h-[min(86svh,760px)] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-[#303644] bg-[#080B12] text-[#F5EFE3] shadow-[0_32px_90px_rgba(0,0,0,0.75)]">
        <div className="flex items-start justify-between gap-4 border-b border-[#303644] bg-[#10182A] px-5 py-4 sm:px-6">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#F27C72]">
              Interactive 3D Model
            </p>
            <h2
              id="model-viewer-modal-title"
              className="font-display mt-1 text-lg font-bold text-[#F5EFE3] sm:text-xl"
            >
              BETAEVO Buds — White / Chrome
            </h2>
            <p className="mt-1 text-xs text-[#A7ABB5]">
              Drag to rotate · Scroll to zoom · Click case or earbuds to interact
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close 3D model viewer"
            className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[#303644] bg-[#151C2B] px-3.5 text-xs font-semibold text-[#F5EFE3] transition-colors hover:border-[#F5EFE3]/45"
          >
            <X className="h-4 w-4" />
            <span className="hidden sm:inline">Close</span>
          </button>
        </div>

        <div className="relative flex-1 bg-[#080B12]">
          <Suspense
            fallback={
              <div className="flex h-full w-full flex-col items-center justify-center gap-4 p-6">
                {OPEN_CASE_PHOTO_URL && (
                  <img
                    src={OPEN_CASE_PHOTO_URL}
                    alt="BETAEVO Buds in White / Chrome"
                    className="max-h-[48%] w-auto rounded-xl object-contain opacity-80"
                  />
                )}
                <p className="text-xs text-[#A7ABB5]">
                  Loading interactive 3D model…
                </p>
              </div>
            }
          >
            <Betaevo3DViewer playIntro className="h-full w-full" />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
