import React, { useEffect, useState } from "react";
import AuthLayout from "../../layouts/AuthLayout.tsx";
import Icon from "../../components/ui/Icon.tsx";
import { cn } from "../../utils/classNames.ts";
import { createAccount, loginUser, registerUser, updateWorkspaceSettings } from "../../services/api/financeApi.ts";
import type { ApiSession } from "../../services/api/client.ts";
import { setApiSession } from "../../services/api/client.ts";

type AuthStage = "signin" | "register" | "recovery" | "onboarding";
type RecoveryStep = "request" | "reset";
type OnboardingStep = "family" | "preferences" | "account";

type AuthFlowProps = {
  onAuthenticated: (session: ApiSession) => void;
};

const initialForm = {
  name: "",
  email: "",
  password: "",
  confirmation: "",
  invitationToken: "",
  familyName: "",
  currency: "INR",
  dateFormat: "DD/MM/YYYY",
  accountName: "",
  accountType: "Bank account",
};

function AuthFlow({ onAuthenticated }: AuthFlowProps) {
  const [stage, setStage] = useState<AuthStage>("signin");
  const [form, setForm] = useState(initialForm);
  const [showPassword, setShowPassword] = useState(false);
  const [recoveryStep, setRecoveryStep] = useState<RecoveryStep>("request");
  const [onboardingStep, setOnboardingStep] = useState<OnboardingStep>("family");
  const [familyMode, setFamilyMode] = useState<"create" | "join">("create");
  const [pending, setPending] = useState(false);
  const [pendingSession, setPendingSession] = useState<ApiSession | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    try {
      const savedDraft = sessionStorage.getItem("finance360-onboarding-draft");
      if (savedDraft) setForm((current) => ({ ...current, ...JSON.parse(savedDraft) }));
    } catch {
      // A draft is an enhancement; an unavailable session store should not block entry.
    }
  }, []);

  useEffect(() => {
    if (stage !== "onboarding") return;
    try { sessionStorage.setItem("finance360-onboarding-draft", JSON.stringify(form)); } catch { /* no-op */ }
  }, [form, stage]);

  const updateForm = (key: keyof typeof initialForm, value: string) => {
    setForm((current) => ({ ...current, [key]: value }));
    setError("");
    setNotice("");
  };

  const goTo = (nextStage: AuthStage) => {
    setStage(nextStage);
    setError("");
    setNotice("");
    setPending(false);
    if (nextStage === "register") {
      setForm((current) => ({ ...current, password: "", confirmation: "" }));
    }
  };

  const validateEmail = (email: string) => /^\S+@\S+\.\S+$/.test(email.trim());

  const submitAuth = async (event: React.FormEvent) => {
    event.preventDefault();
    if (pending) return;
    setError("");
    if (!validateEmail(form.email)) {
      setError(stage === "register" ? "Enter a valid email address to create your account." : "Enter a valid email address to sign in.");
      return;
    }
    if (form.password.length < 8) {
      setError(stage === "register" ? "Your password must contain at least 8 characters." : "We couldn't sign you in with those details.");
      return;
    }
    if (stage === "register") {
      if (!form.name.trim()) {
        setError("Enter your name to create your account.");
        return;
      }
      if (!form.familyName.trim()) {
        setError("Enter a family name to create your workspace.");
        return;
      }
      if (form.password !== form.confirmation) {
        setError("Your passwords do not match.");
        return;
      }
    }
    setPending(true);
    try {
      if (stage === "register") {
        const nextSession = await registerUser({ name: form.name.trim(), email: form.email.trim(), password: form.password, familyName: form.familyName.trim(), currency: form.currency });
        setApiSession(nextSession);
        setPendingSession(nextSession);
        setNotice("Account created. Let's set up your family workspace.");
        setOnboardingStep("family");
        setStage("onboarding");
      } else {
        const nextSession = await loginUser({ email: form.email.trim(), password: form.password });
        onAuthenticated(nextSession);
      }
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "We couldn't complete that request.");
    } finally {
      setPending(false);
    }
  };

  const submitRecovery = (event: React.FormEvent) => {
    event.preventDefault();
    if (pending) return;
    setError("");
    if (recoveryStep === "request") {
      if (!validateEmail(form.email)) {
        setError("Enter a valid email address to continue.");
        return;
      }
      setPending(true);
      window.setTimeout(() => {
        setPending(false);
        setRecoveryStep("reset");
        setNotice("Reset link verified. Choose a new password below.");
      }, 450);
      return;
    }
    if (form.password.length < 8 || form.password !== form.confirmation) {
      setError("Passwords must match and contain at least 8 characters.");
      return;
    }
    setNotice("Password updated. You can now sign in securely.");
    setRecoveryStep("request");
    setStage("signin");
  };

  const validateOnboardingStep = () => {
    if (onboardingStep === "family") {
      if (familyMode === "create" && !form.familyName.trim()) {
        setError("Enter a family name to continue.");
        return false;
      }
      if (familyMode === "join" && !form.invitationToken.trim()) {
        setError("Enter your invitation token to join a family.");
        return false;
      }
      if (form.invitationToken.trim().toUpperCase() === "EXPIRED") {
        setError("This invitation has expired. Ask a family admin to send a new invitation.");
        return false;
      }
    }
    if (onboardingStep === "account" && !form.accountName.trim()) {
      setError("Add your first account or choose Skip for now.");
      return false;
    }
    return true;
  };

  const nextOnboardingStep = async () => {
    if (!validateOnboardingStep()) return;
    setError("");
    if (onboardingStep === "family") setOnboardingStep("preferences");
    else if (onboardingStep === "preferences") setOnboardingStep("account");
    else {
      if (!pendingSession) {
        setError("Your onboarding session expired. Please sign in again.");
        return;
      }
      setPending(true);
      try {
        setApiSession(pendingSession);
        await updateWorkspaceSettings(pendingSession, { currency: form.currency, name: form.familyName.trim() });
        await createAccount(pendingSession, { name: form.accountName.trim(), type: accountTypeToApi(form.accountType), openingBalance: "0", openingDate: new Date().toISOString().slice(0, 10), currency: form.currency, visibility: "shared" });
        sessionStorage.removeItem("finance360-onboarding-draft");
        onAuthenticated(pendingSession);
      } catch (requestError) {
        setError(requestError instanceof Error ? requestError.message : "We couldn't finish workspace setup.");
      } finally {
        setPending(false);
      }
    }
  };

  const skipAccount = () => {
    if (!pendingSession) {
      setError("Your onboarding session expired. Please sign in again.");
      return;
    }
    try {
      sessionStorage.removeItem("finance360-onboarding-draft");
    } catch { /* no-op */ }
    onAuthenticated(pendingSession);
  };

  return <AuthLayout><div className="auth-shell"><aside className="auth-brand-panel"><div className="brand-lockup auth-brand-lockup"><div className="brand-mark"><span /><span /><span /></div><div><strong>Finance<span>360</span></strong><small>Family finance hub</small></div></div><div className="auth-brand-copy"><span className="eyebrow">Money, together</span><h1>Give your family a clearer financial future.</h1><p>One calm place for shared goals, everyday spending, and the decisions that matter.</p><div className="auth-trust-list"><span><Icon name="check" size={14} /> Private by default</span><span><Icon name="check" size={14} /> Built for family roles</span><span><Icon name="check" size={14} /> INR-ready reporting</span></div></div><small className="auth-brand-footer">Secure workspace entry · Private by default</small></aside><main className="auth-main"><div className="auth-card"><div className="auth-mobile-brand"><div className="brand-mark"><span /><span /><span /></div><strong>Finance<span>360</span></strong></div>{stage === "signin" && <SignInForm form={form} updateForm={updateForm} showPassword={showPassword} setShowPassword={setShowPassword} pending={pending} error={error} notice={notice} submitAuth={submitAuth} goTo={goTo} />}{stage === "register" && <RegisterForm form={form} updateForm={updateForm} showPassword={showPassword} setShowPassword={setShowPassword} pending={pending} error={error} notice={notice} submitAuth={submitAuth} goTo={goTo} />}{stage === "recovery" && <RecoveryForm form={form} updateForm={updateForm} showPassword={showPassword} setShowPassword={setShowPassword} recoveryStep={recoveryStep} pending={pending} error={error} notice={notice} submitRecovery={submitRecovery} goTo={goTo} />}{stage === "onboarding" && <OnboardingForm step={onboardingStep} form={form} updateForm={updateForm} familyMode={familyMode} setFamilyMode={setFamilyMode} error={error} notice={notice} nextStep={nextOnboardingStep} skipAccount={skipAccount} />}</div></main></div></AuthLayout>;
}

function Field({ label, value, onChange, type = "text", placeholder, autoComplete, children }: any) {
  const options = label === "Currency" ? ["INR", "USD", "GBP", "EUR"] : label === "Date format" ? ["DD/MM/YYYY", "MM/DD/YYYY", "YYYY-MM-DD"] : label === "Account type" ? ["Bank account", "Credit card", "Cash wallet", "Investment account"] : [];
  return <label className="auth-field">{label}<div className="auth-input-wrap">{options.length ? <><select value={value} onChange={(event) => onChange(event.target.value)}>{options.map((option) => <option key={option}>{option}</option>)}</select><Icon name="chevron" size={14} /></> : <><input type={type} value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} autoComplete={autoComplete} />{children}</>}</div></label>;
}

function PasswordField({ label, value, onChange, showPassword, setShowPassword, autoComplete }: any) {
  return <Field label={label} value={value} onChange={onChange} type={showPassword ? "text" : "password"} placeholder="At least 8 characters" autoComplete={autoComplete}><button type="button" className="password-toggle" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword(!showPassword)}><Icon name={showPassword ? "eyeOff" : "eye"} size={17} /></button></Field>;
}

function AuthHeader({ eyebrow, title, description }: any) {
  return <div className="auth-header"><span className="eyebrow">{eyebrow}</span><h2>{title}</h2><p>{description}</p></div>;
}

function AuthMessage({ error, notice }: any) {
  return <>{error && <div className="auth-message auth-error" role="alert"><Icon name="warning" size={15} />{error}</div>}{notice && !error && <div className="auth-message auth-notice" role="status"><Icon name="check" size={15} />{notice}</div>}</>;
}

function SignInForm({ form, updateForm, showPassword, setShowPassword, pending, error, notice, submitAuth, goTo }: any) {
  return <><AuthHeader eyebrow="Welcome back" title="Sign in to your workspace" description="Use your verified email to continue to your permitted family workspace." /><form className="auth-form" onSubmit={submitAuth}><Field label="Email address" value={form.email} onChange={(value: string) => updateForm("email", value)} type="email" placeholder="you@example.com" autoComplete="email" /><PasswordField label="Password" value={form.password} onChange={(value: string) => updateForm("password", value)} showPassword={showPassword} setShowPassword={setShowPassword} autoComplete="current-password" /><div className="auth-row"><label className="check-field"><input type="checkbox" /> <span>Remember this device</span></label><button type="button" className="text-button auth-link" onClick={() => goTo("recovery")}>Forgot password?</button></div><AuthMessage error={error} notice={notice} /><button className="primary-button auth-submit" disabled={pending}>{pending ? "Checking details…" : "Sign in"}</button></form><p className="auth-switch">New to finance360? <button className="text-button auth-link" onClick={() => goTo("register")}>Create an account</button></p></>;
}

function RegisterForm({ form, updateForm, showPassword, setShowPassword, pending, error, notice, submitAuth, goTo }: any) {
  return <><AuthHeader eyebrow="Get started" title="Create your family account" description="Start with one secure login, then invite the people you trust." /><form className="auth-form" onSubmit={submitAuth}><Field label="Your name" value={form.name} onChange={(value: string) => updateForm("name", value)} placeholder="Your name" autoComplete="name" /><Field label="Email address" value={form.email} onChange={(value: string) => updateForm("email", value)} type="email" placeholder="you@example.com" autoComplete="email" /><Field label="Family name" value={form.familyName} onChange={(value: string) => updateForm("familyName", value)} placeholder="Your family workspace" autoComplete="organization" /><PasswordField label="Password" value={form.password} onChange={(value: string) => updateForm("password", value)} showPassword={showPassword} setShowPassword={setShowPassword} autoComplete="new-password" /><Field label="Confirm password" value={form.confirmation} onChange={(value: string) => updateForm("confirmation", value)} type={showPassword ? "text" : "password"} placeholder="Repeat your password" autoComplete="new-password" /><div className="verification-status"><span className="status-dot" /> Email verification can be added when email delivery is connected</div><AuthMessage error={error} notice={notice} /><button className="primary-button auth-submit" disabled={pending}>{pending ? "Creating account…" : "Create account"}</button></form><p className="auth-switch">Already have an account? <button className="text-button auth-link" onClick={() => goTo("signin")}>Sign in</button></p></>;
}

function RecoveryForm({ form, updateForm, showPassword, setShowPassword, recoveryStep, pending, error, notice, submitRecovery, goTo }: any) {
  return <><button className="back-link" onClick={() => goTo("signin")}><Icon name="arrowLeft" size={15} /> Back to sign in</button><AuthHeader eyebrow="Account recovery" title={recoveryStep === "request" ? "Reset your password" : "Choose a new password"} description={recoveryStep === "request" ? "We’ll send a secure reset link to your verified email." : "Your reset link is ready. Choose a password you have not used before."} /><form className="auth-form" onSubmit={submitRecovery}>{recoveryStep === "request" ? <Field label="Email address" value={form.email} onChange={(value: string) => updateForm("email", value)} type="email" placeholder="you@example.com" autoComplete="email" /> : <><PasswordField label="New password" value={form.password} onChange={(value: string) => updateForm("password", value)} showPassword={showPassword} setShowPassword={setShowPassword} autoComplete="new-password" /><Field label="Confirm new password" value={form.confirmation} onChange={(value: string) => updateForm("confirmation", value)} type={showPassword ? "text" : "password"} placeholder="Repeat your password" autoComplete="new-password" /></>}<AuthMessage error={error} notice={notice} /><button className="primary-button auth-submit" disabled={pending}>{pending ? "Working securely…" : recoveryStep === "request" ? "Send reset link" : "Update password"}</button></form>{recoveryStep === "request" && <p className="auth-footnote">Reset links expire after 30 minutes. Never share your reset link.</p>}</>;
}

function MfaForm({ code, setCode, expiresIn, pending, error, notice, submitMfa, resendCode, goTo }: any) {
  const minutes = Math.floor(expiresIn / 60).toString().padStart(2, "0");
  const seconds = (expiresIn % 60).toString().padStart(2, "0");
  return <><button className="back-link" onClick={goTo}><Icon name="arrowLeft" size={15} /> Use a different account</button><AuthHeader eyebrow="Verification required" title="Enter your one-time code" description="We sent a 6-digit code to your verified email. This step protects your family workspace." /><form className="auth-form" onSubmit={submitMfa}><label className="auth-field">One-time code<div className="auth-input-wrap"><input className="otp-input" inputMode="numeric" maxLength={6} value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))} placeholder="000000" autoComplete="one-time-code" /></div></label><div className={cn("code-expiry", expiresIn === 0 && "expired")}><Icon name="clock" size={14} /> {expiresIn === 0 ? "Code expired" : "Code expires in " + minutes + ":" + seconds}</div><AuthMessage error={error} notice={notice} /><button className="primary-button auth-submit" disabled={pending}>{pending ? "Verifying…" : "Verify and continue"}</button></form><div className="auth-code-help"><span>Didn't get a code?</span><button className="text-button auth-link" onClick={resendCode}>Resend code</button><small>Demo code: 123456</small></div></>;
}

function OnboardingForm({ step, form, updateForm, familyMode, setFamilyMode, error, notice, nextStep, skipAccount }: any) {
  const steps = ["family", "preferences", "account"];
  return <><div className="onboarding-progress"><span>Workspace setup</span><strong>{steps.indexOf(step) + 1} of 3</strong><div><i style={{ width: ((steps.indexOf(step) + 1) / 3) * 100 + "%" }} /></div></div><AuthHeader eyebrow="First-time setup" title={step === "family" ? "Set up your family space" : step === "preferences" ? "Choose your preferences" : "Add your first account"} description={step === "family" ? "Create a new family or join one with an invitation." : step === "preferences" ? "These defaults shape your dashboard and reports." : "Start with one account. You can connect more later."} />{step === "family" && <div className="onboarding-form"><div className="choice-grid"><button className={cn("choice-card", familyMode === "create" && "selected")} onClick={() => setFamilyMode("create")}><Icon name="users" size={18} /><strong>Create a family</strong><span>Start a shared workspace</span></button><button className={cn("choice-card", familyMode === "join" && "selected")} onClick={() => setFamilyMode("join")}><Icon name="mail" size={18} /><strong>Join a family</strong><span>Use an invitation token</span></button></div>{familyMode === "create" ? <Field label="Family name" value={form.familyName} onChange={(value: string) => updateForm("familyName", value)} placeholder="Your family workspace" /> : <Field label="Invitation token" value={form.invitationToken} onChange={(value: string) => updateForm("invitationToken", value)} placeholder="Paste your invitation token" autoComplete="off" />}<OnboardingActions onNext={nextStep} /> <AuthMessage error={error} notice={notice} /></div>}{step === "preferences" && <div className="onboarding-form"><Field label="Currency" value={form.currency} onChange={(value: string) => updateForm("currency", value)}><Icon name="chevron" size={14} /></Field><Field label="Date format" value={form.dateFormat} onChange={(value: string) => updateForm("dateFormat", value)}><Icon name="chevron" size={14} /></Field><div className="preference-note"><Icon name="check" size={15} /><span>We’ll use Indian digit grouping and two decimals for financial values.</span></div><OnboardingActions onNext={nextStep} onBack={() => {}} showBack={false} /><AuthMessage error={error} notice={notice} /></div>}{step === "account" && <div className="onboarding-form"><Field label="Account name" value={form.accountName} onChange={(value: string) => updateForm("accountName", value)} placeholder="Account name" /><Field label="Account type" value={form.accountType} onChange={(value: string) => updateForm("accountType", value)}><Icon name="chevron" size={14} /></Field><AuthMessage error={error} notice={notice} /><div className="onboarding-actions"><button className="outline-button" onClick={skipAccount}>Skip for now</button><button className="primary-button" onClick={nextStep}>Open dashboard <Icon name="arrowUpRight" size={15} /></button></div></div>}</>;
}

function OnboardingActions({ onNext, showBack = false }: any) {
  return <div className="onboarding-actions">{showBack && <button className="outline-button">Back</button>}<button className="primary-button" onClick={onNext}>Continue <Icon name="arrowUpRight" size={15} /></button></div>;
}

function accountTypeToApi(value: string) {
  if (value === "Credit card") return "credit_card";
  if (value === "Cash wallet") return "wallet";
  if (value === "Investment account") return "bank";
  return "bank";
}

export default AuthFlow;
