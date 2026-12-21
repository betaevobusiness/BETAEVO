import React from 'react';
import { BrandMark } from './BrandMark';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return {
      hasError: true,
      message:
        'We ran into an unexpected issue while loading this view. Please reload the page and try again.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('Application error caught by ErrorBoundary:', error.name);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-[100svh] items-center justify-center bg-[#080B12] px-6 text-[#F5EFE3]">
          <div className="w-full max-w-md rounded-2xl border border-[#303644] bg-[#151C2B] p-8 text-center">
            <BrandMark className="mx-auto h-9 w-auto text-[#F5EFE3]" />
            <h1 className="font-display mt-5 text-xl font-bold text-[#F5EFE3]">
              Something went wrong
            </h1>
            <p className="mt-3 text-xs leading-relaxed text-[#A7ABB5]">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 inline-flex h-11 items-center justify-center rounded-xl bg-[#F27C72] px-6 text-xs font-semibold text-[#080B12] transition-colors hover:bg-[#E56A60]"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
