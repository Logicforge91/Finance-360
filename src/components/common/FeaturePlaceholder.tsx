import Icon from "../ui/Icon.tsx";
import PageIntro from "../layout/PageIntro.tsx";
import AccessDeniedState from "./AccessDeniedState.tsx";
import { serverEnforcementNotice } from "../../services/accessControl.ts";
import type { UserRole } from "../../types/finance.ts";

type FeaturePlaceholderProps = { label: string; role: UserRole; announce: (message: string) => void };

export default function FeaturePlaceholder({ label, role, announce }: FeaturePlaceholderProps) {
  const viewerRestricted = role === "Viewer";
  return <><PageIntro eyebrow="Family finance workspace" title={label} description={viewerRestricted ? "This workspace area is not available for your current role." : "Bring this part of your family's financial plan into one shared view."}><button className={viewerRestricted ? "outline-button" : "primary-button"} onClick={() => announce(viewerRestricted ? "Access request sent to an administrator" : label + " setup opened")}><Icon name={viewerRestricted ? "lock" : "plus"} size={16} /> {viewerRestricted ? "Request access" : "Set up " + label.toLowerCase()}</button></PageIntro>{viewerRestricted ? <AccessDeniedState label={label} /> : <section className="card feature-placeholder"><div className="feature-placeholder-icon"><Icon name="sparkles" size={20} /></div><div><h2>{label} is ready for your family</h2><p>Connect records, define sharing rules, and keep everyone aligned in the Morgan family workspace.</p><small>{serverEnforcementNotice}</small></div></section>}</>;
}
