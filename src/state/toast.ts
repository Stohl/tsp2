import { create } from 'zustand';

interface ToastState {
  message: string | null;
  show: (message: string) => void;
}

let timer: ReturnType<typeof setTimeout> | undefined;

/** Kort bekräftelse längst ner på skärmen, t.ex. "12 ord tillagda". */
export const useToast = create<ToastState>((set) => ({
  message: null,
  show: (message) => {
    clearTimeout(timer);
    set({ message });
    timer = setTimeout(() => set({ message: null }), 2800);
  },
}));

export const toast = (message: string) => useToast.getState().show(message);
