import React from 'react';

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

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      let friendly = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message);
        if (parsed.error && parsed.operationType) {
          friendly = `Database access issue (${parsed.operationType} on ${parsed.path || 'resource'}): ${parsed.error}`;
        }
      } catch {
        // non-JSON error
      }

      return (
        <div className="min-h-screen bg-[#F9F8F5] flex items-center justify-center p-6">
          <div className="max-w-lg w-full rounded-xl border border-[#E2DDD3] bg-white p-8">
            <h1 className="font-display text-2xl font-semibold text-[#1E2420]">
              Something went wrong
            </h1>
            <p className="mt-3 text-sm text-[#4A524D] leading-relaxed">{friendly}</p>
            <button
              type="button"
              onClick={() => window.location.assign('/')}
              className="mt-6 px-4 py-2 text-sm font-medium text-white bg-[#1B4332] rounded-lg hover:bg-[#143326]"
            >
              Return Home
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
