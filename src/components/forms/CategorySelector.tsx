import type { Category, CategoryType } from "../../types/finance.ts";

export default function CategorySelector({ categories, value, onChange, type = "expense", label = "Category", disabled = false }: { categories: Category[]; value: string; onChange: (value: string) => void; type?: CategoryType; label?: string; disabled?: boolean }) {
  const available = categories.filter((category) => category.type === type && !category.archived);
  return <label className="shared-select-field">{label}<select value={value} onChange={(event) => onChange(event.target.value)} disabled={disabled}><option value="">Choose a category</option>{available.map((category) => <option key={category.id} value={category.name}>{category.name}</option>)}</select></label>;
}
