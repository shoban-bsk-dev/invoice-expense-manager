import { createContext, useContext, useState, useCallback, useEffect, useMemo } from 'react';

const ToastContext = createContext(null);

export const useToast = () => useContext(ToastContext);

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const showToast = useCallback((message, type = 'info', duration = 3000) => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message, type }]);
    if (duration > 0) {
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, duration);
    }
    return id;
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const variantStyles = {
    success: 'bg-green-600',
    error: 'bg-red-600',
    info: 'bg-blue-600',
    warning: 'bg-amber-600',
  };

  const value = useMemo(() => ({
    showToast,
    dismissToast,
    success: (message, duration = 3000) => showToast(message, 'success', duration),
    error: (message, duration = 3000) => showToast(message, 'error', duration),
    warning: (message, duration = 3000) => showToast(message, 'warning', duration),
    info: (message, duration = 3000) => showToast(message, 'info', duration),
  }), [showToast, dismissToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="fixed top-4 right-4 z-50 flex flex-col gap-2 pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`px-4 py-3 rounded-lg shadow-lg text-white flex items-center gap-3 min-w-[300px] pointer-events-auto ${
              variantStyles[t.type]
            }`}
            role="alert"
            aria-live="polite"
          >
            <span>{t.message}</span>
            <button
              type="button"
              className="ml-auto text-white/70 hover:text-white"
              onClick={() => dismissToast(t.id)}
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
};
