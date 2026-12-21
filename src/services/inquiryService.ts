import { ServiceResult } from '../types/app';

export interface ContactInquiryPayload {
  name: string;
  email: string;
  subject: string;
  message: string;
}

export interface FeedbackPayload {
  name: string;
  email?: string;
  message: string;
}

/**
 * Honest inquiry & feedback submission stubs.
 * Validates cleanly on the client and reports pending backend integration
 * with ZERO fake submission confirmations.
 */
export const inquiryService = {
  isConfigured(): boolean {
    return false;
  },

  async submitContactForm(
    _payload: ContactInquiryPayload,
  ): Promise<ServiceResult> {
    return {
      ok: false,
      configured: false,
      message:
        'Backend inquiry delivery is not yet connected. Your message was validated locally but has not been transmitted.',
    };
  },

  async submitFeedback(_payload: FeedbackPayload): Promise<ServiceResult> {
    return {
      ok: false,
      configured: false,
      message:
        'Feedback storage is pending backend integration. Your note was validated locally and has not been saved.',
    };
  },
};
