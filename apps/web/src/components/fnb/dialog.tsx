"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

// Wrapper <dialog> native memakai staf kit (.l-staf-dialog, data-size,
// data-kind="drawer" | "sheet"), seperti halaman DesainPakeAI yang memanggil
// showModal()/close(). Browser menyediakan backdrop, focus trap, Escape, dan
// fokus kembali. Tandai field awal dengan `data-autofocus`; pakai
// .l-staf-dialog-head / -body / -foot di dalamnya.
export function Dialog({
  open,
  onClose,
  size,
  kind,
  labelledBy,
  className = "",
  closeOnBackdrop = true,
  children,
  ...rest
}: {
  open: boolean;
  onClose: () => void;
  size?: "sm" | "lg";
  kind?: "drawer" | "sheet";
  labelledBy?: string;
  className?: string;
  closeOnBackdrop?: boolean;
  children: ReactNode;
} & Omit<React.DialogHTMLAttributes<HTMLDialogElement>, "open" | "onClose">) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) {
      el.showModal();
      el.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    }
    if (!open && el.open) el.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className={`l-staf-dialog ${className}`.trim()}
      data-size={size}
      data-kind={kind}
      aria-labelledby={labelledBy}
      // Escape: React tetap yang mengatur penutupan.
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        // Klik pada kotak dialog (bukan isinya) adalah backdrop.
        if (closeOnBackdrop && e.target === e.currentTarget) onClose();
      }}
      {...rest}
    >
      {open ? children : null}
    </dialog>
  );
}

/* ---------- Toast (.l-staf-toast, popover="manual") ---------- */

const ToastContext = createContext<(message: string) => void>(() => {});

export function ToastProvider({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [message, setMessage] = useState("");
  const toast = useCallback((msg: string) => {
    setMessage(msg);
    const el = ref.current;
    if (!el) return;
    try {
      if (el.matches(":popover-open")) el.hidePopover();
      el.showPopover();
    } catch {
      /* popover tidak didukung: pesan tetap memperbarui live region */
    }
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      try {
        el.hidePopover();
      } catch {
        /* sudah tersembunyi */
      }
    }, 2600);
  }, []);
  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div ref={ref} className="l-staf-toast" popover="manual" role="status">
        {message}
      </div>
    </ToastContext.Provider>
  );
}

/** `const toast = useToast(); toast("Pesanan disimpan")` */
export function useToast() {
  return useContext(ToastContext);
}
