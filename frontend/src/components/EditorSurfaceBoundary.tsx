import { Component, type ErrorInfo, type ReactNode } from "react";
import { AlertTriangle } from "lucide-react";
import { Card } from "@/components/primitives/Card";

interface EditorSurfaceBoundaryProps {
  children: ReactNode;
  title?: string;
}

interface EditorSurfaceBoundaryState {
  hasError: boolean;
  message?: string;
  stack?: string;
}

export class EditorSurfaceBoundary extends Component<EditorSurfaceBoundaryProps, EditorSurfaceBoundaryState> {
  state: EditorSurfaceBoundaryState = {
    hasError: false,
  };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Editor surface render failed", error, info);
    this.setState({
      message: error.message,
      stack: error.stack || info.componentStack || "",
    });
  }

  render() {
    if (this.state.hasError) {
      return (
        <Card className="border-rose-200 bg-rose-50 p-5 text-sm text-rose-700">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <div className="font-semibold">{this.props.title || "Не удалось отрисовать редактор"}</div>
              <div className="mt-1">
                Интерфейс не упал целиком. Обновите страницу; если проблема повторится, её уже можно будет локализовать по этой зоне.
              </div>
              {this.state.message ? (
                <div className="mt-3 rounded-2xl border border-rose-200 bg-white/80 px-3 py-2 font-mono text-xs leading-5 text-rose-800">
                  {this.state.message}
                </div>
              ) : null}
              {this.state.stack ? (
                <pre className="mt-3 overflow-auto rounded-2xl border border-rose-200 bg-white/80 px-3 py-2 text-xs leading-5 text-rose-800 whitespace-pre-wrap">
                  {this.state.stack}
                </pre>
              ) : null}
            </div>
          </div>
        </Card>
      );
    }

    return this.props.children;
  }
}
