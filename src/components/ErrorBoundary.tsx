import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred in the terminal.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('ErrorBoundary caught error:', error);
  }

  render() {
    if (this.state.hasError) {
      let displayMsg = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message);
        if (parsed?.error) displayMsg = `${parsed.error} (${parsed.operationType || 'operation'})`;
      } catch {
        // Keep raw message
      }

      return (
        <div className="min-h-screen bg-[#0E1116] text-[#E5E9F0] flex items-center justify-center p-6">
          <div className="max-w-md w-full border border-[#252C3D] bg-[#131722] rounded-lg p-6">
            <div className="flex items-center gap-2.5 text-[#F23645] mb-3">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h1 className="text-base font-semibold">Unable to render workspace</h1>
            </div>
            <p className="text-sm text-[#848E9F] mb-5 break-words">{displayMsg}</p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.reload();
              }}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-[#2962FF] hover:bg-[#1E53E5] text-white rounded-md transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Reload DalalDesk
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
