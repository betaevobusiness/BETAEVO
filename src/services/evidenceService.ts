import { ExchangeEvidenceFile } from '../types/app';
import { authService } from './authService';

export const evidenceService = {
  async uploadEvidenceFile(file: File): Promise<ExchangeEvidenceFile> {
    const token = await authService.getIdToken();
    if (!token) {
      throw new Error('Please sign in before uploading evidence files.');
    }

    const res = await fetch('/api/exchanges/evidence/upload', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': file.type || 'application/octet-stream',
        'X-File-Name': file.name.replace(/[^a-zA-Z0-9._ -]/g, '_'),
      },
      body: file,
    });

    const data = (await res.json().catch(() => ({}))) as Partial<ExchangeEvidenceFile> & {
      error?: string;
    };
    if (!res.ok || !data.fileId || !data.fileName || !data.mimeType || !data.kind) {
      throw new Error(data.error || 'Failed to upload evidence file.');
    }
    return {
      fileId: data.fileId,
      fileName: data.fileName,
      mimeType: data.mimeType,
      sizeBytes: Number(data.sizeBytes ?? file.size),
      kind: data.kind,
    };
  },

  async fetchEvidenceObjectUrl(
    fileId: string,
    download = false,
  ): Promise<string> {
    const token = await authService.getIdToken();
    if (!token) {
      throw new Error('Authentication required to view evidence.');
    }

    const url = `/api/exchanges/evidence/${encodeURIComponent(fileId)}${
      download ? '?download=1' : ''
    }`;
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
      const errBody = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(errBody.error || 'Unable to load evidence file.');
    }
    const blob = await res.blob();
    return URL.createObjectURL(blob);
  },

  async downloadEvidence(file: ExchangeEvidenceFile): Promise<void> {
    const objectUrl = await this.fetchEvidenceObjectUrl(file.fileId, true);
    const a = document.createElement('a');
    a.href = objectUrl;
    a.download = file.fileName;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 10_000);
  },
};
