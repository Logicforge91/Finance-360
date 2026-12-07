import { useState, type FormEvent, type ReactNode } from "react";
import Icon from "../ui/Icon.tsx";
import ConfirmationDialog from "./ConfirmationDialog.tsx";

export default function FormDrawer({ open, title, description, onClose, onSubmit, submitLabel = "Save", dirty = false, children }: { open: boolean; title: string; description?: string; onClose: () => void; onSubmit: (event: FormEvent) => void; submitLabel?: string; dirty?: boolean; children: ReactNode }) {
  const [confirmLeave, setConfirmLeave] = useState(false);
  if (!open) return null;
  const close = () => { if (dirty) setConfirmLeave(true); else onClose(); };
  return <><div className="drawer-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) close(); }}><section className="form-drawer" role="dialog" aria-modal="true" aria-labelledby="form-drawer-title"><div className="drawer-heading"><div><span className="eyebrow">Workspace form</span><h2 id="form-drawer-title">{title}</h2>{description && <p>{description}</p>}</div><button className="close-button" aria-label={`Close ${title}`} onClick={close}><Icon name="close" size={18} /></button></div><form onSubmit={onSubmit}><div className="drawer-body">{children}</div><div className="drawer-actions"><button type="button" className="outline-button" onClick={close}>Cancel</button><button type="submit" className="primary-button">{submitLabel}</button></div></form></section></div><ConfirmationDialog open={confirmLeave} title="Leave without saving?" description="Your changes will be discarded and cannot be restored." confirmLabel="Discard changes" danger onCancel={() => setConfirmLeave(false)} onConfirm={onClose} /></>;
}
