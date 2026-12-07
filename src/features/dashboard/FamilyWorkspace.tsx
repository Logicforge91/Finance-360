import Icon from "../../components/ui/Icon.tsx";
import CardHeading from "../../components/ui/CardHeading.tsx";
import { cn } from "../../utils/classNames.ts";
import { formatCurrency } from "../../utils/formatCurrency.ts";
import type { Goal, WorkspaceMember } from "../../types/finance.ts";

type FamilyWorkspaceProps = { memberFilter: string; setMemberFilter: (member: string) => void; announce: (message: string) => void; members: WorkspaceMember[]; goals: Goal[]; currentUserName: string; canMutate: boolean };

function FamilyWorkspace({ memberFilter, setMemberFilter, announce, members, goals, currentUserName, canMutate }: FamilyWorkspaceProps) {
  const activeMembers = members.filter((member) => member.status === "active");
  const featuredGoal = goals.find((goal) => !goal.archived) || goals[0];
  const goalSaved = featuredGoal?.contributions.reduce((total, contribution) => total + (contribution.type === "withdrawal" ? -contribution.amount : contribution.amount), 0) || 0;
  const goalProgress = featuredGoal ? Math.min(100, Math.max(0, Math.round((goalSaved / featuredGoal.target) * 100))) : 0;
  return <div className="family-workspace">
    <section className="card family-members-card">
      <CardHeading title="Your family" subtitle="Everyone's money, moving together" action={canMutate ? <button className="text-button" onClick={() => announce("Invite family member flow opened")}><Icon name="plus" size={14} /> Add member</button> : undefined} />
      <div className="family-member-list">
        <button className={cn("family-member", memberFilter === "Everyone" && "selected")} onClick={() => setMemberFilter("Everyone")}><span className="member-avatar all-members"><Icon name="grid" size={15} /></span><span className="member-copy"><strong>Everyone</strong><small>Shared view</small></span><span className="member-state">{activeMembers.length} member{activeMembers.length === 1 ? "" : "s"}</span></button>
        {activeMembers.map((member) => <button className={cn("family-member", memberFilter === member.name && "selected")} key={member.id} onClick={() => { setMemberFilter(member.name); announce("Showing " + member.name + "'s shared activity"); }}><span className={cn("member-avatar", "member-" + member.tone)}>{member.initials}</span><span className="member-copy"><strong>{member.name}</strong><small>{member.name === currentUserName ? "You · Account owner" : "Family member"}</small></span><span className="member-state">{member.invitationStatus === "accepted" ? "Active" : member.invitationStatus}</span></button>)}
      </div>
    </section>
    <section className="card family-goal-card">
      <div className="family-goal-top"><span className="goal-badge"><Icon name="sparkles" size={14} /></span><span className="goal-label">Shared family goal</span><button className="more-button" aria-label="More family goal options"><Icon name="more" size={17} /></button></div>
      {featuredGoal ? <><h2>{featuredGoal.name}</h2><p>Shared contributions tracked without double-counting account balances.</p><div className="goal-amounts"><strong>{formatCurrency(goalSaved)}</strong><span>of {formatCurrency(featuredGoal.target)}</span><b>{goalProgress}%</b></div><div className="goal-progress"><span style={{ width: goalProgress + "%" }} /></div><div className="goal-footer"><span><i /> {goalProgress >= 100 ? "Goal completed" : goalProgress >= 50 ? "On track to reach goal" : "Getting started"}</span><button className="text-button" onClick={() => announce("Family goal details opened")}>View goal <Icon name="arrowUpRight" size={14} /></button></div></> : <div className="empty-state"><strong>No shared goals yet</strong><span>Create a goal to plan your next family milestone.</span></div>}
    </section>
  </div>;
}

export default FamilyWorkspace;
