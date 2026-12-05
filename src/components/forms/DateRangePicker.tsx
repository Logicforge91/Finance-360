type DateRange = { from: string; to: string };

export default function DateRangePicker({ value, onChange, label = "Date range" }: { value: DateRange; onChange: (value: DateRange) => void; label?: string }) {
  return <fieldset className="date-range-picker"><legend>{label}</legend><label>From<input type="date" value={value.from} onChange={(event) => onChange({ ...value, from: event.target.value })} /></label><span aria-hidden="true">→</span><label>To<input type="date" value={value.to} min={value.from} onChange={(event) => onChange({ ...value, to: event.target.value })} /></label></fieldset>;
}
