import Icon from "../ui/Icon.tsx";
import { serverEnforcementNotice } from "../../services/accessControl.ts";

export default function AccessDeniedState({ label }: { label: string }) {
  return <section className="card access-denied" role="alert"><div className="access-denied-icon"><Icon name="lock" size={22} /></div><div><span className="eyebrow">Access denied</span><h2>{label} is restricted for Viewer role</h2><p>You can view authorized shared records, but you cannot manage this area. Ask an Admin to grant access or change your workspace role.</p><small>{serverEnforcementNotice}</small></div></section>;
}
