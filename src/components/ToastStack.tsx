import { BellRing, CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { ToastNotice } from '../types/trading';

interface ToastStackProps {
  toasts: ToastNotice[];
  onDismiss: (id: string) => void;
}

export function ToastStack({ toasts, onDismiss }: ToastStackProps) {
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 w-80 max-w-[calc(100vw-2rem)] pointer-events-none">
      {toasts.map((t) => {
        const icon =
          t.kind === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-[#089981] shrink-0 mt-0.5" />
          ) : t.kind === 'error' ? (
            <AlertCircle className="w-4 h-4 text-[#F23645] shrink-0 mt-0.5" />
          ) : t.kind === 'alert' ? (
            <BellRing className="w-4 h-4 text-[#F59E0B] shrink-0 mt-0.5" />
          ) : (
            <Info className="w-4 h-4 text-[#2962FF] shrink-0 mt-0.5" />
          );

        const borderClass =
          t.kind === 'success'
            ? 'border-[#089981]/50'
            : t.kind === 'error'
            ? 'border-[#F23645]/50'
            : t.kind === 'alert'
            ? 'border-[#F59E0B]/50'
            : 'border-[#252C3D]';

        return (
          <div
            key={t.id}
            role="status"
            className={`pointer-events-auto flex items-start gap-2.5 bg-[#171C28] border ${borderClass} rounded-md px-3.5 py-2.5 shadow-lg shadow-black/40 text-sm transition-all`}
          >
            {icon}
            <div className="min-w-0 flex-1">
              <div className="font-medium text-[#E5E9F0] leading-snug">{t.title}</div>
              {t.detail && (
                <div className="text-xs text-[#848E9F] mt-0.5 font-mono tabular-nums break-words">
                  {t.detail}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(t.id)}
              className="text-[#848E9F] hover:text-[#E5E9F0] p-0.5 transition-colors cursor-pointer"
              aria-label="Dismiss notification"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
