import { useState, type FormEvent } from "react";
import Icon from "../../components/ui/Icon.tsx";
import CardHeading from "../../components/ui/CardHeading.tsx";
import PageIntro from "../../components/layout/PageIntro.tsx";
import AccessDeniedState from "../../components/common/AccessDeniedState.tsx";
import type { FamilyAccess, FamilyInvitationDraft, FamilyWorkspace, UserRole, WorkspaceInvitation, WorkspaceMember } from "../../types/finance.ts";
import { canRemoveMember, defaultAccessForRole, formatInviteDate } from "./familyService.ts";
import { cn } from "../../utils/classNames.ts";
import { useConfirm } from "../../components/common/ConfirmationProvider.tsx";

type FamilyWorkspaceProps = {
  workspace: FamilyWorkspace;
  currentRole: UserRole;
  onInvite: (draft: FamilyInvitationDraft) => void;
  onResendInvitation: (invitationId: string) => void;
  onRevokeInvitation: (invitationId: string) => void;
  onUpdateMember: (memberId: string, role: UserRole, access: FamilyAccess) => void;
  onRemoveMember: (memberId: string) => void;
  onSaveSettings: (settings: FamilyWorkspace["settings"]) => void;
  announce: (message: string) => void;
};

export default function FamilyWorkspace({ workspace, currentRole, onInvite, onResendInvitation, onRevokeInvitation, onUpdateMember, onRemoveMember, onSaveSettings, announce }: FamilyWorkspaceProps) {
  const confirmAction = useConfirm();
  const [query, setQuery] = useState("");
  const [selectedMember, setSelectedMember] = useState<WorkspaceMember | null>(null);
  const [showInvite, setShowInvite] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const canManage = currentRole === "Admin";
  const members = workspace.members.filter((member) => !query.trim() || [member.name, member.email, member.status].join(" ").toLowerCase().includes(query.trim().toLowerCase()));
  const activeMembers = workspace.members.filter((member) => member.status === "active");
  const pendingInvitations = workspace.invitations.filter((invitation) => invitation.status === "pending" || invitation.status === "expired");
  const owner = workspace.members.find((member) => member.id === workspace.settings.ownerId);
  const revokeInvitation = (invitationId: string) => {
    void confirmAction({ title: "Revoke invitation?", description: "The invitation link will stop working immediately. You can send a new invitation later.", confirmLabel: "Revoke invitation", danger: true }).then((confirmed) => {
      if (!confirmed) return;
      onRevokeInvitation(invitationId);
      announce("Invitation revoked");
    });
  };

  if (currentRole === "Viewer") return <><PageIntro eyebrow="Workspace membership" title="Family" description="Membership and sharing controls are restricted to workspace administrators.">{null}</PageIntro><AccessDeniedState label="Family management" /></>;

  return <>
    <PageIntro eyebrow="Workspace membership" title="Family" description={`Manage who can access ${workspace.settings.familyName} finances and keep every permission explicit.`}>
      {canManage && <button className="outline-button" onClick={() => setShowSettings(true)}><Icon name="settings" size={16} /> Workspace settings</button>}
      {canManage && <button className="primary-button" onClick={() => setShowInvite(true)}><Icon name="plus" size={17} /> Invite member</button>}
    </PageIntro>
    <div className="stats-strip family-stats">
      <div><span>Active members</span><strong>{activeMembers.length}</strong><small>{activeMembers.filter((member) => member.isOwner).length} active workspace owner{activeMembers.filter((member) => member.isOwner).length === 1 ? "" : "s"}</small></div>
      <div><span>Pending invitations</span><strong>{pendingInvitations.filter((invitation) => invitation.status === "pending").length}</strong><small>{pendingInvitations.filter((invitation) => invitation.status === "expired").length} expired invitation{pendingInvitations.filter((invitation) => invitation.status === "expired").length === 1 ? "" : "s"}</small></div>
      <div><span>Default sharing</span><strong>{workspace.settings.defaultVisibility === "private" ? "Private" : "Shared"}</strong><small>New records start {workspace.settings.defaultVisibility === "private" ? "private" : "shared"}</small></div>
      <div><span>Workspace owner</span><strong>{owner?.name || "Unavailable"}</strong><small>Only an owner can change membership</small></div>
    </div>
    <div className="family-management-layout">
      <section className="card family-members-panel">
        <div className="family-panel-heading">
          <CardHeading title="Members" subtitle="Active and revoked workspace access" />
          <label className="search-field family-search"><Icon name="search" size={17} /><span className="sr-only">Search members</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search members or email" /></label>
        </div>
        {members.length ? <div className="workspace-member-list">{members.map((member) => <MemberRow key={member.id} member={member} canManage={canManage} onOpen={() => setSelectedMember(member)} />)}</div> : <div className="empty-state"><Icon name="users" size={22} /><strong>No members match</strong><span>Try another name, email, or status.</span></div>}
      </section>
      <aside className="family-side-column">
        <section className="card sharing-card">
          <CardHeading title="Sharing rules" subtitle="Private by default" />
          <div className="sharing-rule"><span className="sharing-rule-icon"><Icon name="lock" size={15} /></span><div><strong>Private records stay private</strong><small>Members only see shared records and reports they are authorized to view.</small></div></div>
          <div className="sharing-rule"><span className="sharing-rule-icon shared"><Icon name="users" size={15} /></span><div><strong>Shared records are explicit</strong><small>Manage-shared access is separate from viewing shared records.</small></div></div>
          <div className="sharing-rule"><span className="sharing-rule-icon reports"><Icon name="chart" size={15} /></span><div><strong>Reports follow access</strong><small>Aggregate totals are available only for permitted records.</small></div></div>
        </section>
        <section className="card invitation-panel">
          <CardHeading title="Invitations" subtitle="Resend or revoke before acceptance" />
          {pendingInvitations.length ? <div className="invitation-list">{pendingInvitations.map((invitation) => <InvitationRow key={invitation.id} invitation={invitation} canManage={canManage} onResend={() => { onResendInvitation(invitation.id); announce("Invitation resent"); }} onRevoke={() => revokeInvitation(invitation.id)} />)}</div> : <p className="family-empty-copy">No pending or expired invitations.</p>}
          {canManage && <button className="text-button full-width" onClick={() => setShowInvite(true)}>Invite another member <Icon name="arrowUpRight" size={15} /></button>}
        </section>
      </aside>
    </div>
    {selectedMember && <MemberDetailModal member={selectedMember} canManage={canManage} canRemove={canRemoveMember(workspace, selectedMember.id)} onClose={() => setSelectedMember(null)} onSave={(role, access) => { onUpdateMember(selectedMember.id, role, access); setSelectedMember(null); announce("Member permissions updated"); }} onRemove={() => { onRemoveMember(selectedMember.id); setSelectedMember(null); announce("Member access revoked"); }} />}
    {showInvite && <InviteModal existingMembers={workspace.members} invitations={workspace.invitations} onClose={() => setShowInvite(false)} onInvite={(draft) => { onInvite(draft); setShowInvite(false); announce("Invitation sent"); }} />}
    {showSettings && <WorkspaceSettingsModal settings={workspace.settings} owner={owner} members={workspace.members} onClose={() => setShowSettings(false)} onSave={(settings) => { onSaveSettings(settings); setShowSettings(false); announce("Workspace settings saved"); }} />}
  </>;
}

function MemberRow({ member, canManage, onOpen }: { member: WorkspaceMember; canManage: boolean; onOpen: () => void }) {
  return <article className={cn("workspace-member-row", member.status === "revoked" && "workspace-member-revoked")}><span className={cn("workspace-member-avatar", "member-avatar-" + member.tone)}>{member.initials}</span><div className="workspace-member-copy"><strong>{member.name}{member.isOwner && <span className="owner-chip">Owner</span>}</strong><span>{member.email}</span><small>{member.lastActiveAt ? "Last active " + member.lastActiveAt : "No activity yet"}</small></div><div className="workspace-member-role"><span className="workspace-role">{member.isOwner ? "Owner" : "Family member"}</span><span className={cn("workspace-status", member.status)}>{member.status === "active" ? member.invitationStatus === "accepted" ? "Accepted" : "Pending" : "Access revoked"}</span></div>{canManage && member.status === "active" ? <button className="outline-button compact" onClick={onOpen}>Manage</button> : member.status === "revoked" ? <span className="family-revoked-label">Revoked</span> : <button className="outline-button compact" onClick={onOpen}>View</button>}</article>;
}

function InvitationRow({ invitation, canManage, onResend, onRevoke }: { invitation: WorkspaceInvitation; canManage: boolean; onResend: () => void; onRevoke: () => void }) {
  return <div className="invitation-row"><span className="invitation-icon"><Icon name="mail" size={15} /></span><div><strong>{invitation.email}</strong><small>Family member · Expires {formatInviteDate(invitation.expiresAt)}</small></div><span className={cn("invitation-status", invitation.status)}>{invitation.status}</span>{canManage && <div className="invitation-actions">{invitation.status === "expired" && <button className="text-button" onClick={onResend}>Resend</button>}{invitation.status === "pending" && <button className="text-button" onClick={onResend}>Resend</button>}<button className="text-button danger-text" onClick={onRevoke}>Revoke</button></div>}</div>;
}

function MemberDetailModal({ member, canManage, canRemove, onClose, onSave, onRemove }: { member: WorkspaceMember; canManage: boolean; canRemove: boolean; onClose: () => void; onSave: (role: UserRole, access: FamilyAccess) => void; onRemove: () => void }) {
  const confirmAction = useConfirm();
  const [role, setRole] = useState<UserRole>(member.role);
  const [access, setAccess] = useState<FamilyAccess>(member.access);
  const updateRole = (value: UserRole) => { setRole(value); setAccess(defaultAccessForRole(value)); };
  const toggleAccess = (key: keyof FamilyAccess) => setAccess((current) => ({ ...current, [key]: !current[key] }));
  const requestRemove = () => {
    if (!canRemove) return;
    void confirmAction({ title: member.isOwner ? "Remove workspace owner?" : "Remove family member?", description: member.isOwner ? "Another owner must remain in the workspace. This member will lose access to shared records." : "Their workspace access will be revoked. Private records will remain hidden and cannot be recovered through this membership.", confirmLabel: "Remove access", danger: true }).then((confirmed) => {
      if (confirmed) onRemove();
    });
  };
  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className="modal member-detail-modal" role="dialog" aria-modal="true" aria-labelledby="member-detail-title"><div className="modal-header"><div><span className="eyebrow">Member permissions</span><h2 id="member-detail-title">{member.name}</h2></div><button className="close-button" onClick={onClose} aria-label="Close member detail"><Icon name="close" size={19} /></button></div><div className="member-detail-hero"><span className={cn("workspace-member-avatar", "member-avatar-" + member.tone)}>{member.initials}</span><div><strong>{member.email}</strong><small>{member.isOwner ? "Workspace owner" : member.status === "revoked" ? "Access revoked" : "Joined " + (member.joinedAt || "not recorded")}</small></div><span className={cn("workspace-status", member.status)}>{member.status === "active" ? "Active" : "Revoked"}</span></div>{member.status === "revoked" ? <div className="family-revoked-note"><Icon name="lock" size={15} /><span>This membership is revoked. It cannot view shared records or receive workspace updates.</span></div> : <><div className="family-permission-section"><CardHeading title="Workspace role" subtitle={member.isOwner ? "Owners retain administrator access" : "Role sets the starting permission template"} /><label className="transaction-form-field">Role<div className="select-wrap"><select value={role} disabled={member.isOwner || !canManage} onChange={(event) => updateRole(event.target.value as UserRole)}><option>Admin</option><option>Member</option><option>Viewer</option></select><Icon name="chevron" size={14} /></div></label></div><div className="family-permission-section"><CardHeading title="Granular access" subtitle="Private records are never granted here" /><AccessToggle label="View shared records" description="See records explicitly marked shared." checked={access.viewSharedRecords} disabled={!canManage || member.isOwner} onChange={() => toggleAccess("viewSharedRecords")} /><AccessToggle label="Manage shared records" description="Create and update shared records." checked={access.manageSharedRecords} disabled={!canManage || member.isOwner} onChange={() => toggleAccess("manageSharedRecords")} /><AccessToggle label="View reports" description="See reports built from permitted records." checked={access.viewReports} disabled={!canManage || member.isOwner} onChange={() => toggleAccess("viewReports")} /><AccessToggle label="Manage own records" description="Create and update personal records." checked={access.manageOwnRecords} disabled={!canManage || member.isOwner} onChange={() => toggleAccess("manageOwnRecords")} /><div className="private-access-note"><Icon name="shield" size={14} /> Private-by-default records remain inaccessible unless the underlying record is explicitly shared.</div></div></>}{canManage && member.status === "active" && <div className="modal-actions member-modal-actions"><button className="outline-button danger-button" disabled={!canRemove} onClick={requestRemove}><Icon name="trash" size={15} /> {canRemove ? "Remove access" : "Last owner cannot be removed"}</button><span className="modal-action-spacer" />{!member.isOwner && <button className="primary-button" onClick={() => onSave(role, access)}>Save permissions</button>}</div>}{!canManage && member.status === "active" && <div className="bill-readonly-note"><Icon name="lock" size={14} /> You can view membership, but only an Admin can change permissions.</div>}</section></div>;
}

function InviteModal({ existingMembers, invitations, onClose, onInvite }: { existingMembers: WorkspaceMember[]; invitations: WorkspaceInvitation[]; onClose: () => void; onInvite: (draft: FamilyInvitationDraft) => void }) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<UserRole>("Member");
  const [access, setAccess] = useState<FamilyAccess>(defaultAccessForRole("Member"));
  const [error, setError] = useState("");
  const updateRole = (value: UserRole) => { setRole(value); setAccess(defaultAccessForRole(value)); };
  const toggleAccess = (key: keyof FamilyAccess) => setAccess((current) => ({ ...current, [key]: !current[key] }));
  const submit = (event: FormEvent) => { event.preventDefault(); const normalized = email.trim().toLowerCase(); if (!/^\S+@\S+\.\S+$/.test(normalized)) return setError("Enter a valid email address."); if (existingMembers.some((member) => member.email === normalized && member.status === "active") || invitations.some((invitation) => invitation.email === normalized && invitation.status === "pending")) return setError("This email already has active or pending access."); onInvite({ email: normalized, role, access }); };
  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className="modal invite-modal" role="dialog" aria-modal="true" aria-labelledby="invite-title"><div className="modal-header"><div><span className="eyebrow">Workspace invitation</span><h2 id="invite-title">Invite a family member</h2></div><button className="close-button" onClick={onClose} aria-label="Close invitation form"><Icon name="close" size={19} /></button></div><form className="invite-form" onSubmit={submit}><label className="transaction-form-field">Email address<input type="email" value={email} onChange={(event) => { setEmail(event.target.value); setError(""); }} placeholder="name@example.com" autoComplete="email" required /></label><label className="transaction-form-field">Role<div className="select-wrap"><select value={role} onChange={(event) => updateRole(event.target.value as UserRole)}><option>Admin</option><option>Member</option><option>Viewer</option></select><Icon name="chevron" size={14} /></div></label><div className="invite-scope"><CardHeading title="Access scope" subtitle="Choose the records and actions this invitation can use" /><AccessToggle label="View shared records" description="See records explicitly shared with the workspace." checked={access.viewSharedRecords} onChange={() => toggleAccess("viewSharedRecords")} /><AccessToggle label="Manage shared records" description="Create and update authorized shared records." checked={access.manageSharedRecords} onChange={() => toggleAccess("manageSharedRecords")} /><AccessToggle label="View reports" description="View reports from permitted records." checked={access.viewReports} onChange={() => toggleAccess("viewReports")} /><AccessToggle label="Manage own records" description="Manage personal records without exposing them." checked={access.manageOwnRecords} onChange={() => toggleAccess("manageOwnRecords")} /></div><div className="private-access-note"><Icon name="lock" size={14} /> Private records remain private by default. This invitation does not grant access to another member's private records.</div>{error && <div className="form-error" role="alert"><Icon name="warning" size={14} />{error}</div>}<div className="modal-actions"><button type="button" className="outline-button" onClick={onClose}>Cancel</button><button type="submit" className="primary-button"><Icon name="mail" size={15} /> Send invitation</button></div></form></section></div>;
}

function WorkspaceSettingsModal({ settings, owner, members, onClose, onSave }: { settings: FamilyWorkspace["settings"]; owner?: WorkspaceMember; members: WorkspaceMember[]; onClose: () => void; onSave: (settings: FamilyWorkspace["settings"]) => void }) {
  const [familyName, setFamilyName] = useState(settings.familyName);
  const [currency, setCurrency] = useState(settings.currency);
  const [dateFormat, setDateFormat] = useState(settings.dateFormat);
  const [defaultVisibility, setDefaultVisibility] = useState(settings.defaultVisibility);
  const [ownerId, setOwnerId] = useState(settings.ownerId);
  const [error, setError] = useState("");
  const submit = (event: FormEvent) => { event.preventDefault(); if (!familyName.trim()) return setError("Enter a family name."); onSave({ ...settings, familyName: familyName.trim(), currency, dateFormat, defaultVisibility, ownerId }); };
  const activeMembers = members.filter((member) => member.status === "active");
  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className="modal workspace-settings-modal" role="dialog" aria-modal="true" aria-labelledby="workspace-settings-title"><div className="modal-header"><div><span className="eyebrow">Workspace configuration</span><h2 id="workspace-settings-title">Family settings</h2></div><button className="close-button" onClick={onClose} aria-label="Close workspace settings"><Icon name="close" size={19} /></button></div><form className="workspace-settings-form" onSubmit={submit}><div className="form-grid"><label className="transaction-form-field">Family name<input value={familyName} onChange={(event) => setFamilyName(event.target.value)} /></label><label className="transaction-form-field">Currency<div className="select-wrap"><select value={currency} onChange={(event) => setCurrency(event.target.value)}><option>INR</option><option>USD</option><option>GBP</option><option>EUR</option></select><Icon name="chevron" size={14} /></div></label><label className="transaction-form-field">Date format<div className="select-wrap"><select value={dateFormat} onChange={(event) => setDateFormat(event.target.value)}><option>DD/MM/YYYY</option><option>MM/DD/YYYY</option><option>YYYY-MM-DD</option></select><Icon name="chevron" size={14} /></div></label><label className="transaction-form-field">New record visibility<div className="select-wrap"><select value={defaultVisibility} onChange={(event) => setDefaultVisibility(event.target.value as "private" | "shared")}><option value="private">Private by default</option><option value="shared">Shared by default</option></select><Icon name="chevron" size={14} /></div></label><label className="transaction-form-field">Transfer ownership<div className="select-wrap"><select value={ownerId} onChange={(event) => setOwnerId(event.target.value)}>{activeMembers.map((member) => <option key={member.id} value={member.id}>{member.name}{member.id === settings.ownerId ? " (current owner)" : ""}</option>)}</select><Icon name="chevron" size={14} /></div></label></div><div className="workspace-owner-card"><span className="workspace-owner-icon"><Icon name="shield" size={16} /></span><div><strong>Workspace owner</strong><span>{activeMembers.find((member) => member.id === ownerId)?.name || owner?.name || "Owner unavailable"} · {activeMembers.find((member) => member.id === ownerId)?.email || owner?.email || ""}</span><small>Ownership transfers administrator access. At least one active owner must remain in the workspace.</small></div></div><div className="settings-privacy-note"><Icon name="lock" size={14} /> Changing the default affects new records only. Existing private records keep their current visibility.</div>{error && <div className="form-error" role="alert"><Icon name="warning" size={14} />{error}</div>}<div className="modal-actions"><button type="button" className="outline-button" onClick={onClose}>Cancel</button><button type="submit" className="primary-button">Save settings</button></div></form></section></div>;
}

function AccessToggle({ label, description, checked, disabled = false, onChange }: { label: string; description: string; checked: boolean; disabled?: boolean; onChange: () => void }) { return <label className={cn("access-toggle", disabled && "disabled")}><span><strong>{label}</strong><small>{description}</small></span><input type="checkbox" checked={checked} disabled={disabled} onChange={onChange} /></label>; }
