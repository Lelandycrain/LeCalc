import { create } from 'zustand';

interface ToastState {
  message: string | null;
  token: number;
  showToast: (message: string) => void;
  clearToast: (token?: number) => void;
}

let timer: ReturnType<typeof setTimeout> | null = null;

export const useToastStore = create<ToastState>((set, get) => ({
  message: null,
  token: 0,
  showToast: (message) => {
    if (timer) clearTimeout(timer);
    const token = get().token + 1;
    set({ message, token });
    timer = setTimeout(() => set({ message: null }), 2600);
  },
  clearToast: (token) => {
    if (token !== undefined && token !== get().token) return;
    set({ message: null });
  }
}));
