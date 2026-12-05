import type { ReactNode } from "react";
import StatePanel from "../common/StatePanel.tsx";

export type DataTableColumn<T> = { key: string; label: string; render: (row: T) => ReactNode; align?: "left" | "right" };

type DataTableProps<T> = { columns: DataTableColumn<T>[]; rows: T[]; rowKey: (row: T) => string; loading?: boolean; emptyTitle?: string; emptyDescription?: string; error?: string };

export default function DataTable<T>({ columns, rows, rowKey, loading = false, emptyTitle, emptyDescription, error }: DataTableProps<T>) {
  if (loading) return <StatePanel kind="loading" compact />;
  if (error) return <StatePanel kind="error" compact description={error} />;
  if (!rows.length) return <StatePanel kind="empty" compact title={emptyTitle} description={emptyDescription} />;
  return <div className="data-table-scroll"><table className="data-table"><thead><tr>{columns.map((column) => <th key={column.key} className={column.align === "right" ? "align-right" : undefined}>{column.label}</th>)}</tr></thead><tbody>{rows.map((row) => <tr key={rowKey(row)}>{columns.map((column) => <td key={column.key} className={column.align === "right" ? "align-right" : undefined}>{column.render(row)}</td>)}</tr>)}</tbody></table></div>;
}
