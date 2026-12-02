import React from 'react';
import { AlertOctagon, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastItem {
  id: string;
  message: string;
  type: ToastType;
}

interface ToastStackProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

export const ToastStack: React.FC<ToastStackProps> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;

  const styleMap: Record<ToastType, string> = {
    success: 'bg-slate-900/95 border-emerald-400/50 text-white',
    error: 'bg-rose-950/95 border-rose-400/60 text-white',
    warning: 'bg-amber-950/95 border-amber-400/60 text-amber-50',
    info: 'bg-slate-900/95 border-sky-400/50 text-white'
  };

  const renderIcon = (type: ToastType) => {
    switch (type) {
      case 'success':
        return <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />;
      case 'error':
        return <AlertOctagon className="w-4 h-4 shrink-0 text-rose-400" />;
      case 'warning':
        return <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400" />;
      default:
        return <Info className="w-4 h-4 shrink-0 text-sky-400" />;
    }
  };

  return (
    <div className="fixed top-4 right-4 left-4 md:left-auto md:w-96 z-[4000] flex flex-col gap-2 pointer-events-none">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`pointer-events-auto backdrop-blur-md border rounded-2xl px-4 py-3 shadow-2xl flex items-center gap-3 text-xs font-semibold animate-toast-in ${styleMap[t.type]}`}
        >
          {renderIcon(t.type)}
          <span className="flex-1 leading-snug">{t.message}</span>
          <button
            type="button"
            onClick={() => onDismiss(t.id)}
            className="text-white/60 hover:text-white p-0.5 transition"
            aria-label="Dismiss notification"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
};
