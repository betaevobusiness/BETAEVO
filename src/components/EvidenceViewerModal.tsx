import React, { useEffect, useState } from 'react';
import { Download, Film, Image as ImageIcon, Loader2, X } from 'lucide-react';
import { evidenceService } from '../services/evidenceService';
import { ExchangeEvidenceFile } from '../types/app';

interface EvidenceViewerModalProps {
  open: boolean;
  onClose: () => void;
  files: ExchangeEvidenceFile[];
  exchangeId: string;
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const EvidenceViewerModal: React.FC<EvidenceViewerModalProps> = ({
  open,
  onClose,
  files,
  exchangeId,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activeFile = files[activeIndex] ?? null;

  useEffect(() => {
    if (!open) return;
    setActiveIndex(0);
  }, [open, exchangeId]);

  useEffect(() => {
    if (!open || !activeFile) return;
    let cancelled = false;
    let createdUrl: string | null = null;

    setLoading(true);
    setError(null);
    setObjectUrl(null);

    evidenceService
      .fetchEvidenceObjectUrl(activeFile.fileId)
      .then((url) => {
        if (cancelled) {
          URL.revokeObjectURL(url);
          return;
        }
        createdUrl = url;
        setObjectUrl(url);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to load private evidence file.',
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [open, activeFile?.fileId]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleDownload = async () => {
    if (!activeFile) return;
    setDownloading(true);
    setError(null);
    try {
      await evidenceService.downloadEvidence(activeFile);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to download file.',
      );
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={`Evidence viewer for ${exchangeId}`}
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#303644] bg-[#10182A] text-[#F5EFE3] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 border-b border-[#303644] bg-[#080B12]/70 px-5 py-4">
          <div>
            <h3 className="font-display text-base font-semibold text-[#F5EFE3]">
              Evidence Viewer
            </h3>
            <p className="font-mono text-xs tabular-nums text-[#A7ABB5]">
              {exchangeId} · {files.length} file{files.length === 1 ? '' : 's'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {activeFile && (
              <button
                type="button"
                onClick={handleDownload}
                disabled={downloading}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#303644] bg-[#151C2B] px-3 py-1.5 text-xs font-medium text-[#F5EFE3] transition hover:border-[#F27C72]/60 disabled:opacity-50"
              >
                {downloading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Download className="h-3.5 w-3.5" />
                )}
                Download
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close evidence viewer"
              className="rounded-lg border border-[#303644] p-1.5 text-[#A7ABB5] transition hover:border-[#F27C72]/60 hover:text-[#F5EFE3]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex min-h-0 flex-1 flex-col md:flex-row">
          <div className="max-h-40 shrink-0 overflow-y-auto border-b border-[#303644] bg-[#080B12]/40 p-3 md:max-h-none md:w-64 md:border-b-0 md:border-r">
            {files.length === 0 ? (
              <p className="p-2 text-xs text-[#A7ABB5]">
                No evidence files attached.
              </p>
            ) : (
              <div className="space-y-2">
                {files.map((file, idx) => {
                  const selected = idx === activeIndex;
                  return (
                    <button
                      key={file.fileId}
                      type="button"
                      onClick={() => setActiveIndex(idx)}
                      className={`flex w-full items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition ${
                        selected
                          ? 'border-[#F27C72]/60 bg-[#F27C72]/10 text-[#F5EFE3]'
                          : 'border-[#303644]/70 bg-[#151C2B]/60 text-[#A7ABB5] hover:border-[#303644] hover:text-[#F5EFE3]'
                      }`}
                    >
                      {file.kind === 'video' ? (
                        <Film className="h-4 w-4 shrink-0 text-[#F27C72]" />
                      ) : (
                        <ImageIcon className="h-4 w-4 shrink-0 text-[#F27C72]" />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-medium">
                          {file.fileName}
                        </p>
                        <p className="font-mono text-[10px] tabular-nums text-[#A7ABB5]">
                          {file.kind.toUpperCase()} · {formatSize(file.sizeBytes)}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex min-h-[300px] flex-1 flex-col items-center justify-center bg-[#080B12] p-5">
            {loading && (
              <div className="flex flex-col items-center gap-2 text-sm text-[#A7ABB5]">
                <Loader2 className="h-6 w-6 animate-spin text-[#F27C72]" />
                <span>Decrypting private evidence file…</span>
              </div>
            )}

            {!loading && error && (
              <div className="max-w-md rounded-xl border border-[#F27C72]/40 bg-[#F27C72]/10 p-4 text-center text-sm text-[#F5EFE3]">
                {error}
              </div>
            )}

            {!loading && !error && objectUrl && activeFile && (
              <div className="flex w-full flex-col items-center gap-3">
                {activeFile.kind === 'video' ? (
                  <video
                    src={objectUrl}
                    controls
                    className="max-h-[60vh] w-full rounded-xl border border-[#303644] bg-black"
                  />
                ) : (
                  <img
                    src={objectUrl}
                    alt={activeFile.fileName}
                    className="max-h-[60vh] w-auto rounded-xl border border-[#303644] object-contain"
                  />
                )}
                <p className="font-mono text-xs text-[#A7ABB5]">
                  {activeFile.fileName} ({activeFile.mimeType} ·{' '}
                  {formatSize(activeFile.sizeBytes)})
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
