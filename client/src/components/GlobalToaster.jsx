import { useEffect } from 'react';
import { useToast } from './ui/Toast';

export default function GlobalToaster() {
  const toast = useToast();
  useEffect(() => {
    const handler = (e) => {
      const { message, type } = e.detail || {};
      if (message) toast.showToast(message, type || 'error', 3000);
    };
    window.addEventListener('app:toast', handler);
    return () => window.removeEventListener('app:toast', handler);
  }, [toast]);
  return null;
}
