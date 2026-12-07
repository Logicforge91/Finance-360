import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import ConfirmationDialog from "../forms/ConfirmationDialog.tsx";

export type ConfirmationOptions = {
  title: string;
  description: string;
  confirmLabel?: string;
  danger?: boolean;
};

type ConfirmationRequest = ConfirmationOptions & {
  resolve: (confirmed: boolean) => void;
};

type ConfirmationContextValue = (options: ConfirmationOptions) => Promise<boolean>;

const ConfirmationContext = createContext<ConfirmationContextValue | null>(null);

export function ConfirmationProvider({ children }: { children: ReactNode }) {
  const [request, setRequest] = useState<ConfirmationRequest | null>(null);
  const requestRef = useRef<ConfirmationRequest | null>(null);

  const confirm = useCallback((options: ConfirmationOptions) => new Promise<boolean>((resolve) => {
    const previous = requestRef.current;
    previous?.resolve(false);
    const next = { ...options, resolve };
    requestRef.current = next;
    setRequest(next);
  }), []);

  const finish = useCallback((confirmed: boolean) => {
    const active = requestRef.current;
    if (!active) return;
    active.resolve(confirmed);
    requestRef.current = null;
    setRequest(null);
  }, []);

  useEffect(() => () => {
    requestRef.current?.resolve(false);
  }, []);

  return <ConfirmationContext.Provider value={confirm}>
    {children}
    <ConfirmationDialog
      open={Boolean(request)}
      title={request?.title || "Confirm action"}
      description={request?.description || "Are you sure you want to continue?"}
      confirmLabel={request?.confirmLabel}
      danger={request?.danger}
      onCancel={() => finish(false)}
      onConfirm={() => finish(true)}
    />
  </ConfirmationContext.Provider>;
}

export function useConfirm() {
  const context = useContext(ConfirmationContext);
  if (!context) throw new Error("useConfirm must be used within ConfirmationProvider");
  return context;
}
