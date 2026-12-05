import Icon from "../ui/Icon.tsx";

export default function ToastNotification({ message, onDismiss }: { message: string; onDismiss?: () => void }) {
  return <div className="toast" role="status" aria-live="polite"><span className="toast-check"><Icon name="check" size={14} /></span><span>{message}</span>{onDismiss && <button className="toast-dismiss" aria-label="Dismiss notification" onClick={onDismiss}><Icon name="close" size={14} /></button>}</div>;
}
