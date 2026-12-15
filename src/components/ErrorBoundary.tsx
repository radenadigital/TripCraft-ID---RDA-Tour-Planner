import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      errorMessage: '',
    };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'Terjadi gangguan pada aplikasi.',
    };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
    console.error('Application ErrorBoundary caught:', error, errorInfo);
  }

  handleRecover = (): void => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  render(): React.ReactNode {
    if (this.state.hasError) {
      let friendlyDetail =
        'Terjadi kendala saat memproses data. Anda dapat mencoba kembali atau memuat ulang halaman.';
      try {
        const parsed = JSON.parse(this.state.errorMessage) as {
          error?: string;
          operationType?: string;
          path?: string;
        };
        if (parsed?.error) {
          friendlyDetail = `Koneksi database mengalami kendala (${parsed.operationType || 'akses'}: ${parsed.error}).`;
        }
      } catch {
        // non-JSON error message
      }

      return (
        <div className="min-h-screen maroon-gold-canvas flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-[#FFFDF8] dark:bg-[#24060D] border border-amber-300/70 dark:border-amber-500/30 rounded-2xl p-6 shadow-xl text-center">
            <div className="w-12 h-12 mx-auto mb-4 rounded-xl bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 flex items-center justify-center border border-rose-200 dark:border-rose-500/30">
              <AlertTriangle className="w-6 h-6" aria-hidden="true" />
            </div>
            <h1 className="text-lg font-bold text-[#6E1223] dark:text-amber-50 mb-2">
              Terjadi Kendala Sementara
            </h1>
            <p className="text-sm text-stone-600 dark:text-amber-100/80 mb-5 leading-relaxed">
              {friendlyDetail}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={this.handleRecover}
                className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl text-sm font-semibold bg-gradient-to-r from-[#7A1326] to-[#5B0D1B] text-amber-50 hover:from-[#8D172D] hover:to-[#6E1223] transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>Kembali ke Aplikasi</span>
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl text-sm font-semibold border border-stone-300 dark:border-amber-500/30 text-stone-700 dark:text-amber-100 hover:bg-stone-100 dark:hover:bg-amber-500/10 transition-colors cursor-pointer"
              >
                Muat Ulang Halaman
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
