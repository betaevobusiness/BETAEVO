import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Film,
  Image as ImageIcon,
  Loader2,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  ALLOWED_IMAGE_MIME_TYPES,
  ALLOWED_VIDEO_MIME_TYPES,
  EVIDENCE_REQUIRED_REASONS,
  EXCHANGE_REASONS,
  MAX_IMAGE_SIZE_BYTES,
  MAX_VIDEO_SIZE_BYTES,
} from '../config/commerce';
import { getDisplayProductName, getOrderItemColour } from '../data/product';
import { commerceService } from '../services/commerceService';
import { evidenceService } from '../services/evidenceService';
import {
  ExchangeEvidenceFile,
  OrderRecord,
  UserProfile,
} from '../types/app';

interface ExchangeRequestModalProps {
  open: boolean;
  onClose: () => void;
  order: OrderRecord | null;
  user: UserProfile;
  onSubmitted: (exchangeId: string) => void;
  onOpenPolicy: () => void;
}

const ACCEPTED_TYPES = [
  ...ALLOWED_IMAGE_MIME_TYPES,
  ...ALLOWED_VIDEO_MIME_TYPES,
].join(',');

export const ExchangeRequestModal: React.FC<ExchangeRequestModalProps> = ({
  open,
  onClose,
  order,
  user,
  onSubmitted,
  onOpenPolicy,
}) => {
  const [reason, setReason] = useState<string>(EXCHANGE_REASONS[0]);
  const [description, setDescription] = useState('');
  const [uploadedFiles, setUploadedFiles] = useState<ExchangeEvidenceFile[]>([]);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setReason(EXCHANGE_REASONS[0]);
    setDescription('');
    setUploadedFiles([]);
    setError(null);
  }, [open, order?.id]);

  if (!open || !order) return null;

  const firstItem = order.items[0];
  const needsEvidence = EVIDENCE_REQUIRED_REASONS.has(reason);
  const deadlineLabel = order.exchangeDeadlineAt
    ? new Date(order.exchangeDeadlineAt).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : 'N/A';

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files || []);
    e.target.value = '';
    if (selected.length === 0) return;

    if (uploadedFiles.length + selected.length > 10) {
      setError('You can attach up to 10 evidence files per exchange request.');
      return;
    }

    setError(null);
    setUploading(true);
    try {
      const next: ExchangeEvidenceFile[] = [];
      for (const file of selected) {
        const isImage = (ALLOWED_IMAGE_MIME_TYPES as readonly string[]).includes(
          file.type,
        );
        const isVideo = (ALLOWED_VIDEO_MIME_TYPES as readonly string[]).includes(
          file.type,
        );
        if (!isImage && !isVideo) {
          throw new Error(
            `Unsupported file type for "${file.name}". Use JPG, PNG, WebP, MP4, WebM, or MOV.`,
          );
        }
        if (isImage && file.size > MAX_IMAGE_SIZE_BYTES) {
          throw new Error(`Image "${file.name}" exceeds the 8 MB limit.`);
        }
        if (isVideo && file.size > MAX_VIDEO_SIZE_BYTES) {
          throw new Error(`Video "${file.name}" exceeds the 35 MB limit.`);
        }
        const uploaded = await evidenceService.uploadEvidenceFile(file);
        next.push(uploaded);
      }
      setUploadedFiles((prev) => [...prev, ...next]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to upload selected files.',
      );
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveFile = (fileId: string) => {
    setUploadedFiles((prev) => prev.filter((f) => f.fileId !== fileId));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (reason === 'Other' && description.trim().length < 10) {
      setError(
        'Please explain your reason in detail (at least 10 characters) when selecting "Other".',
      );
      return;
    }
    if (description.trim().length < 10) {
      setError('Please describe the issue in at least 10 characters.');
      return;
    }
    if (needsEvidence && uploadedFiles.length === 0) {
      setError(
        'Please attach supporting photo or video evidence for damaged, defective, or dysfunctional product requests.',
      );
      return;
    }

    setSubmitting(true);
    try {
      const exchangeId = await commerceService.submitExchangeRequest({
        user,
        order,
        reason,
        description,
        evidenceFiles: uploadedFiles,
      });
      onSubmitted(exchangeId);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to submit exchange request. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="exchange-request-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#303644] bg-[#10182A] text-[#F5EFE3] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#303644] bg-[#080B12]/70 px-6 py-5">
          <div>
            <h2
              id="exchange-request-title"
              className="font-display text-lg font-semibold text-[#F5EFE3]"
            >
              Request Product Exchange
            </h2>
            <p className="mt-1 text-xs text-[#A7ABB5]">
              15-Day Exchange Policy (not a return policy) · Eligible until{' '}
              <span className="font-medium text-[#F5EFE3]">{deadlineLabel}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close exchange request modal"
            className="rounded-lg border border-[#303644] p-2 text-[#A7ABB5] transition hover:border-[#F27C72]/60 hover:text-[#F5EFE3]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto px-6 py-5">
          <div className="mb-5 grid grid-cols-1 gap-3 rounded-xl border border-[#303644] bg-[#151C2B] p-4 sm:grid-cols-2">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-[#A7ABB5]">
                Order ID
              </p>
              <p className="mt-0.5 font-mono text-sm font-medium text-[#F5EFE3]">
                {order.id}
              </p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wider text-[#A7ABB5]">
                Product
              </p>
              <p className="mt-0.5 text-sm font-medium text-[#F5EFE3]">
                {getDisplayProductName(firstItem?.name)} ×{' '}
                {firstItem?.quantity || 1}
              </p>
              <p className="mt-0.5 text-xs text-[#A7ABB5]">
                Colour:{' '}
                <span className="font-medium text-[#F5EFE3]">
                  {order.items
                    .map((i) => getOrderItemColour(i))
                    .filter((v, idx, arr) => arr.indexOf(v) === idx)
                    .join(', ')}
                </span>
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label
                htmlFor="exchange-reason"
                className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#A7ABB5]"
              >
                Reason for Exchange
              </label>
              <select
                id="exchange-reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full rounded-xl border border-[#303644] bg-[#080B12] px-4 py-2.5 text-sm text-[#F5EFE3] outline-none transition focus:border-[#F27C72]"
              >
                {EXCHANGE_REASONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="exchange-description"
                className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#A7ABB5]"
              >
                Detailed Description{' '}
                {reason === 'Other' ? '(Required)' : '(Required)'}
              </label>
              <textarea
                id="exchange-description"
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={
                  reason === 'Other'
                    ? 'Please clearly explain why you are requesting an exchange…'
                    : 'Describe the issue, when you noticed it, and any helpful details for verification…'
                }
                className="w-full resize-none rounded-xl border border-[#303644] bg-[#080B12] px-4 py-3 text-sm text-[#F5EFE3] placeholder-[#A7ABB5]/50 outline-none transition focus:border-[#F27C72]"
              />
            </div>

            <div className="rounded-xl border border-[#303644] bg-[#080B12]/60 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#F5EFE3]">
                    Photo & Video Evidence{' '}
                    {needsEvidence ? (
                      <span className="text-[#F27C72]">(Required)</span>
                    ) : (
                      <span className="text-[#A7ABB5]">(Optional)</span>
                    )}
                  </p>
                  <p className="mt-1 text-xs text-[#A7ABB5]">
                    Upload clear photos (JPG/PNG/WebP, max 8 MB each) and/or videos
                    (MP4/WebM/MOV, max 35 MB each) demonstrating the issue. Files
                    are stored privately and accessible only to you and the BETAEVO team.
                  </p>
                </div>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#F27C72]/50 bg-[#F27C72]/10 px-3.5 py-2 text-xs font-semibold text-[#F27C72] transition hover:bg-[#F27C72]/20">
                  {uploading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Upload className="h-3.5 w-3.5" />
                  )}
                  {uploading ? 'Uploading…' : 'Upload Files'}
                  <input
                    type="file"
                    multiple
                    accept={ACCEPTED_TYPES}
                    onChange={handleFileChange}
                    disabled={uploading}
                    className="sr-only"
                  />
                </label>
              </div>

              {uploadedFiles.length > 0 && (
                <ul className="mt-3 space-y-2">
                  {uploadedFiles.map((file) => (
                    <li
                      key={file.fileId}
                      className="flex items-center justify-between gap-3 rounded-lg border border-[#303644] bg-[#151C2B] px-3 py-2 text-xs"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        {file.kind === 'video' ? (
                          <Film className="h-4 w-4 shrink-0 text-[#F27C72]" />
                        ) : (
                          <ImageIcon className="h-4 w-4 shrink-0 text-[#F27C72]" />
                        )}
                        <span className="truncate text-[#F5EFE3]">
                          {file.fileName}
                        </span>
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveFile(file.fileId)}
                        aria-label={`Remove ${file.fileName}`}
                        className="text-[#A7ABB5] transition hover:text-[#F27C72]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {error && (
              <div className="flex items-start gap-2 rounded-xl border border-[#F27C72]/50 bg-[#F27C72]/10 p-3 text-xs text-[#F5EFE3]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#F27C72]" />
                <span>{error}</span>
              </div>
            )}
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#303644] pt-4">
            <button
              type="button"
              onClick={onOpenPolicy}
              className="text-xs font-medium text-[#A7ABB5] underline underline-offset-4 transition hover:text-[#F27C72]"
            >
              View 15-Day Exchange Policy & Terms
            </button>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-[#303644] px-4 py-2 text-xs font-medium text-[#A7ABB5] transition hover:text-[#F5EFE3]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || uploading}
                className="inline-flex items-center gap-2 rounded-lg bg-[#F27C72] px-5 py-2 text-xs font-semibold text-[#080B12] transition hover:bg-[#E56A60] disabled:opacity-50"
              >
                {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Submit Exchange Request
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
