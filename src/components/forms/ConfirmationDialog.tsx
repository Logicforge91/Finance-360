import Icon from "../ui/Icon.tsx";

export default function ConfirmationDialog({ open, title, description, confirmLabel = "Confirm", danger = false, onCancel, onConfirm }: { open: boolean; title: string; description: string; confirmLabel?: string; danger?: boolean; onCancel: () => void; onConfirm: () => void }) {
  if (!open) return null;
  return <div className="modal-backdrop" role="presentation"><section className="modal confirmation-dialog" role="alertdialog" aria-modal="true" aria-labelledby="confirmation-dialog-title" aria-describedby="confirmation-dialog-description"><span className="confirmation-dialog-icon"><Icon name={danger ? "warning" : "shield"} size={19} /></span><h2 id="confirmation-dialog-title">{title}</h2><p id="confirmation-dialog-description">{description}</p><div className="modal-actions"><button className="outline-button" onClick={onCancel}>Cancel</button><button className={danger ? "outline-button danger-button" : "primary-button"} onClick={onConfirm}>{confirmLabel}</button></div></section></div>;
}
