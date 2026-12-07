import { useEffect, useRef } from "react";
import Icon from "../ui/Icon.tsx";

export default function ConfirmationDialog({ open, title, description, confirmLabel = "Confirm", danger = false, onCancel, onConfirm }: { open: boolean; title: string; description: string; confirmLabel?: string; danger?: boolean; onCancel: () => void; onConfirm: () => void }) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    cancelRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCancel();
      if (event.key === "Tab") {
        event.preventDefault();
        if (document.activeElement === cancelRef.current) confirmRef.current?.focus();
        else cancelRef.current?.focus();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, onCancel]);

  if (!open) return null;
  return <div className="modal-backdrop confirmation-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onCancel(); }}><section className="modal confirmation-dialog" role="alertdialog" aria-modal="true" aria-labelledby="confirmation-dialog-title" aria-describedby="confirmation-dialog-description"><span className="confirmation-dialog-icon"><Icon name={danger ? "warning" : "shield"} size={19} /></span><h2 id="confirmation-dialog-title">{title}</h2><p id="confirmation-dialog-description">{description}</p><div className="modal-actions"><button ref={cancelRef} className="outline-button" onClick={onCancel}>Cancel</button><button ref={confirmRef} className={danger ? "outline-button danger-button" : "primary-button"} onClick={onConfirm}>{confirmLabel}</button></div></section></div>;
}
