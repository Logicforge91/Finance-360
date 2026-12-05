import { useId } from "react";

type MoneyInputProps = { label: string; value: string; onChange: (value: string) => void; error?: string; currency?: string; name?: string; required?: boolean; disabled?: boolean };

export default function MoneyInput({ label, value, onChange, error, currency = "₹", name, required = true, disabled = false }: MoneyInputProps) {
  const id = useId();
  const inputId = name || id;
  return <label className="money-input-field" htmlFor={inputId}>{label}<div className="money-input-control"><span aria-hidden="true">{currency}</span><input id={inputId} name={name} inputMode="decimal" type="text" value={value} onChange={(event) => onChange(event.target.value)} aria-invalid={Boolean(error)} aria-describedby={error ? `${inputId}-error` : undefined} required={required} disabled={disabled} placeholder="0.00" /></div>{error && <small id={`${inputId}-error`} className="field-error" role="alert">{error}</small>}</label>;
}
