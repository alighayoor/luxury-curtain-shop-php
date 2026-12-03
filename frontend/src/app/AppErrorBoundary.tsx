import { Component, type ErrorInfo, type ReactNode } from "react";
import { ErrorState } from "../components/common/ErrorState";
import { strings } from "../strings";

interface AppErrorBoundaryProps {
  children: ReactNode;
}

interface AppErrorBoundaryState {
  error: Error | null;
}

export class AppErrorBoundary extends Component<
  AppErrorBoundaryProps,
  AppErrorBoundaryState
> {
  state: AppErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): AppErrorBoundaryState {
    return { error };
  }

  componentDidCatch(_error: Error, _errorInfo: ErrorInfo) {
    return;
  }

  render() {
    if (this.state.error) {
      return (
        <main className="app-state">
          <ErrorState message={strings.unexpectedError} onRetry={() => window.location.reload()} />
        </main>
      );
    }
    return this.props.children;
  }
}
