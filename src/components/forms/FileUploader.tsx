import { useId, useRef } from "react";
import Icon from "../ui/Icon.tsx";

export default function FileUploader({ label = "Receipt or attachment", accept = ".pdf,.png,.jpg,.jpeg,.csv", onSelect, disabled = false }: { label?: string; accept?: string; onSelect: (file: File | null) => void; disabled?: boolean }) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  return <div className="file-uploader"><input ref={inputRef} id={inputId} type="file" accept={accept} hidden disabled={disabled} onChange={(event) => onSelect(event.target.files?.[0] || null)} /><button type="button" className="file-uploader-trigger" onClick={() => inputRef.current?.click()} disabled={disabled}><Icon name="upload" size={17} /><span><strong>{label}</strong><small>Choose a file · secure upload required</small></span></button></div>;
}
