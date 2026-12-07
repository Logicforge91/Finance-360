import { useEffect, useState, type FormEvent } from "react";
import Icon from "../../components/ui/Icon.tsx";
import PageIntro from "../../components/layout/PageIntro.tsx";
import type { AuditEvent, FamilyWorkspace, ThemePreference, WorkspaceMember } from "../../types/finance.ts";
import { cn } from "../../utils/classNames.ts";

type SettingsWorkspaceProps = {
  settings: FamilyWorkspace["settings"];
  members: WorkspaceMember[];
  auditLog: AuditEvent[];
  themePreference: ThemePreference;
  onThemePreferenceChange: (preference: ThemePreference) => void;
  onSaveSettings: (settings: FamilyWorkspace["settings"]) => void;
  onNavigate: (label: string) => void;
  announce: (message: string) => void;
};

const themeOptions: Array<{ value: ThemePreference; label: string; description: string; icon: string }> = [
  { value: "light", label: "Light", description: "Bright and focused", icon: "sun" },
  { value: "system", label: "System", description: "Follow your device", icon: "settings" },
  { value: "dark", label: "Dark", description: "Easy on the eyes", icon: "moon" },
];

export default function SettingsWorkspace({ settings, members, auditLog, themePreference, onThemePreferenceChange, onSaveSettings, onNavigate, announce }: SettingsWorkspaceProps) {
  const [draft, setDraft] = useState(settings);
  const [error, setError] = useState("");
  const canManage = true;
  const owner = members.find((member) => member.id === settings.ownerId && member.status === "active");

  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  const update = <K extends keyof typeof draft>(key: K, value: (typeof draft)[K]) => {
    setDraft((current) => ({ ...current, [key]: value }));
    setError("");
  };

  const save = (event: FormEvent) => {
    event.preventDefault();
    if (!canManage) return;
    if (!draft.familyName.trim()) {
      setError("Enter a family name to save workspace settings.");
      return;
    }
    onSaveSettings({ ...draft, familyName: draft.familyName.trim() });
    announce("Workspace preferences saved");
  };

  return <>
    <PageIntro eyebrow="Workspace preferences" title="Settings" description="Shape how your family workspace looks, formats money, and handles new records.">
      <button className="outline-button" onClick={() => onNavigate("Family")}><Icon name="users" size={16} /> Manage family access</button>
    </PageIntro>

    <div className="settings-workspace-grid">
      <section className="card settings-appearance-card">
        <div className="settings-section-heading"><div><span className="eyebrow">Personal preference</span><h2>Appearance</h2><p>Choose the theme that feels right for your daily money check-in.</p></div><span className="settings-section-icon"><Icon name="sparkles" size={18} /></span></div>
        <div className="settings-theme-options" role="radiogroup" aria-label="Theme preference">{themeOptions.map((option) => <button key={option.value} className={cn("settings-theme-option", themePreference === option.value && "selected")} onClick={() => { onThemePreferenceChange(option.value); announce(`${option.label} theme selected`); }} role="radio" aria-checked={themePreference === option.value}><span><Icon name={option.icon} size={17} /></span><strong>{option.label}</strong><small>{option.description}</small>{themePreference === option.value && <Icon name="check" size={15} />}</button>)}</div>
        <div className="settings-note"><Icon name="shield" size={15} /><span>Your preference is saved to this device. Workspace data remains scoped to the signed-in family.</span></div>
      </section>

      <section className="card settings-access-card">
        <div className="settings-section-heading"><div><span className="eyebrow">Permission overview</span><h2>Access & privacy</h2><p>Private-by-default records stay protected from workspace aggregates.</p></div><span className="settings-section-icon indigo"><Icon name="lock" size={18} /></span></div>
        <div className="settings-access-list"><div><span className="settings-list-icon"><Icon name="shield" size={15} /></span><div><strong>Signed-in account</strong><small>Single-user owner access</small></div><b>Owner</b></div><div><span className="settings-list-icon"><Icon name="users" size={15} /></span><div><strong>Workspace owner</strong><small>{owner?.name || "Owner unavailable"}</small></div><button className="text-button" onClick={() => onNavigate("Family")}>View <Icon name="arrowUpRight" size={13} /></button></div><div><span className="settings-list-icon"><Icon name="lock" size={15} /></span><div><strong>New records</strong><small>Default visibility for new entries</small></div><b>{settings.defaultVisibility === "private" ? "Private" : "Shared"}</b></div></div>
        <button className="outline-button settings-full-button" onClick={() => onNavigate("Family")}><Icon name="settings" size={15} /> Review permissions</button>
      </section>

      <section className="card settings-form-card">
        <div className="settings-section-heading"><div><span className="eyebrow">Family defaults</span><h2>Workspace details</h2><p>These defaults apply to new records and future reports. Existing records keep their current settings.</p></div><span className="settings-section-icon amber"><Icon name="settings" size={18} /></span></div>
        <form className="settings-form" onSubmit={save}>
          <div className="form-grid"><label className="transaction-form-field">Family name<input value={draft.familyName} onChange={(event) => update("familyName", event.target.value)} disabled={!canManage} /></label><label className="transaction-form-field">Currency<div className="select-wrap"><select value={draft.currency} onChange={(event) => update("currency", event.target.value)} disabled={!canManage}><option>INR</option><option>USD</option><option>GBP</option><option>EUR</option></select><Icon name="chevron" size={14} /></div></label><label className="transaction-form-field">Date format<div className="select-wrap"><select value={draft.dateFormat} onChange={(event) => update("dateFormat", event.target.value)} disabled={!canManage}><option>DD/MM/YYYY</option><option>MM/DD/YYYY</option><option>YYYY-MM-DD</option></select><Icon name="chevron" size={14} /></div></label><label className="transaction-form-field">New record visibility<div className="select-wrap"><select value={draft.defaultVisibility} onChange={(event) => update("defaultVisibility", event.target.value as "private" | "shared")} disabled={!canManage}><option value="private">Private by default</option><option value="shared">Shared by default</option></select><Icon name="chevron" size={14} /></div></label></div>
          {error && <div className="form-error" role="alert"><Icon name="warning" size={14} />{error}</div>}
          {canManage && <div className="modal-actions"><span className="settings-form-hint"><Icon name="check" size={13} /> Changes apply to new records</span><button className="primary-button" type="submit">Save workspace defaults</button></div>}
        </form>
      </section>

      <section className="card settings-audit-card">
        <div className="settings-section-heading"><div><span className="eyebrow">Security history</span><h2>Workspace activity</h2><p>Recent changes are recorded by the service for accountability.</p></div><span className="settings-section-icon indigo"><Icon name="shield" size={18} /></span></div>
        {auditLog.length ? <div className="settings-audit-list">{auditLog.slice(0, 8).map((event) => <div className="settings-audit-row" key={event.id}><span className="settings-audit-icon"><Icon name={event.action === "removed" ? "trash" : event.action === "created" ? "plus" : "edit"} size={14} /></span><div><strong>{event.summary}</strong><small>{event.actorName} · {formatAuditTime(event.timestamp)}</small></div><span>{event.resourceId ? "Record change" : "Workspace change"}</span></div>)}</div> : <div className="empty-state settings-audit-empty"><Icon name="shield" size={20} /><strong>No recorded changes yet</strong><span>New workspace changes will appear here.</span></div>}
      </section>
    </div>
  </>;
}

function formatAuditTime(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" }).format(date);
}
