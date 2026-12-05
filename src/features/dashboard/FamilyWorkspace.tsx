import React from "react";
import Icon from "../../components/ui/Icon.tsx";
import CardHeading from "../../components/ui/CardHeading.tsx";
import { familyMembers } from "../../data/financeData.ts";
import { cn } from "../../utils/classNames.ts";

function FamilyWorkspace({ memberFilter, setMemberFilter, announce }) {
  return <div className="family-workspace">
    <section className="card family-members-card">
      <CardHeading title="Your family" subtitle="Everyone's money, moving together" action={<button className="text-button" onClick={() => announce("Invite family member flow opened")}><Icon name="plus" size={14} /> Add member</button>} />
      <div className="family-member-list">
        <button className={cn("family-member", memberFilter === "Everyone" && "selected")} onClick={() => setMemberFilter("Everyone")}><span className="member-avatar all-members"><Icon name="grid" size={15} /></span><span className="member-copy"><strong>Everyone</strong><small>Shared view</small></span><span className="member-state">4 members</span></button>
        {familyMembers.map((member) => <button className={cn("family-member", memberFilter === member.name && "selected")} key={member.name} onClick={() => { setMemberFilter(member.name); announce("Showing " + member.name + "'s shared activity"); }}><span className={cn("member-avatar", "member-" + member.tone)}>{member.initials}</span><span className="member-copy"><strong>{member.name}</strong><small>{member.role}</small></span><span className={cn("member-state", member.state === "2 tasks" && "needs-attention")}>{member.state}</span></button>)}
      </div>
    </section>
    <section className="card family-goal-card">
      <div className="family-goal-top"><span className="goal-badge"><Icon name="sparkles" size={14} /></span><span className="goal-label">Shared family goal</span><button className="more-button" aria-label="More family goal options"><Icon name="more" size={17} /></button></div>
      <h2>Summer home fund</h2><p>Saving together for a week by the sea.</p>
      <div className="goal-amounts"><strong>₹8,450.00</strong><span>of ₹12,000.00</span><b>70%</b></div>
      <div className="goal-progress"><span /></div>
      <div className="goal-footer"><span><i /> On track to reach goal</span><button className="text-button" onClick={() => announce("Family goal details opened")}>View goal <Icon name="arrowUpRight" size={14} /></button></div>
    </section>
  </div>;
}

export default FamilyWorkspace;
