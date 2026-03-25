import { create } from 'zustand';

const DEFAULT_DURATION = 4000;

export const useToastStore = create((set, get) => ({
  toasts: [],
  pushToast: ({ title, description = '', variant = 'info', duration = DEFAULT_DURATION }) => {
    const id = crypto.randomUUID();
    const toast = { id, title, description, variant };
    set((state) => ({ toasts: [...state.toasts, toast] }));

    if (duration > 0) {
      window.setTimeout(() => {
        get().removeToast(id);
      }, duration);
    }

    return id;
  },
  removeToast: (id) => set((state) => ({ toasts: state.toasts.filter((toast) => toast.id !== id) })),
  clearToasts: () => set({ toasts: [] })
}));

export const toast = {
  success(title, description = '') {
    return useToastStore.getState().pushToast({ title, description, variant: 'success' });
  },
  error(title, description = '') {
    return useToastStore.getState().pushToast({ title, description, variant: 'error', duration: 5000 });
  },
  info(title, description = '') {
    return useToastStore.getState().pushToast({ title, description, variant: 'info' });
  },
  warning(title, description = '') {
    return useToastStore.getState().pushToast({ title, description, variant: 'warning', duration: 5000 });
  }
};
