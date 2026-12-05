import type { WorkspaceMember } from "../../types/finance.ts";

export default function MemberSelector({ members, value, onChange, label = "Member", includeFamily = true }: { members: WorkspaceMember[]; value: string; onChange: (value: string) => void; label?: string; includeFamily?: boolean }) {
  return <label className="shared-select-field">{label}<select value={value} onChange={(event) => onChange(event.target.value)}><option value="">{includeFamily ? "Everyone" : "Choose a member"}</option>{members.filter((member) => member.status === "active").map((member) => <option key={member.id} value={member.id}>{member.name}</option>)}</select></label>;
}
