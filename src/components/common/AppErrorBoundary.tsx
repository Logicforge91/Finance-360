import { Component, type ErrorInfo, type ReactNode } from "react";
import StatePanel from "./StatePanel.tsx";

type AppErrorBoundaryProps = { children: ReactNode };
type AppErrorBoundaryState = { hasError: boolean };

export default class AppErrorBoundary extends Component<AppErrorBoundaryProps, AppErrorBoundaryState> {
  state: AppErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): AppErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // Keep the production UI generic while retaining a useful development trace.
    console.error("Finance 360 workspace error", error, info.componentStack);
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <StatePanel
        kind="error"
        title="This workspace area could not load"
        description="Your records are safe. Try this area again or use another section from the navigation."
        actionLabel="Try again"
        onAction={() => this.setState({ hasError: false })}
      />
    );
  }
}
