import React, { useEffect } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

export default function Toast({ toasts, onDismiss }) {
  if (!toasts || toasts.length === 0) return null;

  return (
    <div className="toast-container">
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} onDismiss={onDismiss} />
      ))}
    </div>
  );
}

function ToastItem({ toast, onDismiss }) {
  useEffect(() => {
    const timer = setTimeout(() => {
      onDismiss(toast.id);
    }, toast.duration || 4500);
    return () => clearTimeout(timer);
  }, [toast, onDismiss]);

  const icons = {
    success: <CheckCircle2 size={18} className="text-emerald-400 flex-shrink-0" />,
    error: <AlertCircle size={18} className="text-rose-400 flex-shrink-0" />,
    info: <Info size={18} className="text-sky-400 flex-shrink-0" />,
  };

  return (
    <div className={`toast toast-${toast.type || 'info'}`}>
      {icons[toast.type] || icons.info}
      <span style={{ flex: 1 }}>{toast.message}</span>
      <button
        onClick={() => onDismiss(toast.id)}
        style={{ background: 'none', border: 'none', color: 'inherit', opacity: 0.8, cursor: 'pointer', padding: '2px' }}
        title="Dismiss"
      >
        <X size={15} />
      </button>
    </div>
  );
}
