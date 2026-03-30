import { Minus, Square, X, Brain, Settings } from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";

export default function TitleBar() {
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <div className="titlebar-drag h-10 bg-surface-elevated border-b border-surface-border flex items-center justify-between px-4 shrink-0">
      {/* Logo + nav */}
      <div className="flex items-center gap-4 titlebar-no-drag">
        <button onClick={() => navigate("/")} className="flex items-center gap-2 hover:opacity-80 transition-opacity">
          <Brain className="w-5 h-5 text-accent" />
          <span className="text-sm font-bold">MeetingMind</span>
        </button>
        <button
          onClick={() => navigate("/settings")}
          className={`p-1.5 rounded-lg transition-all duration-200 ${
            location.pathname === "/settings"
              ? "text-accent bg-accent/10"
              : "text-gray-500 hover:text-white hover:bg-surface-hover"
          }`}
        >
          <Settings className="w-4 h-4" />
        </button>
      </div>

      {/* Window controls */}
      <div className="flex items-center titlebar-no-drag">
        <button
          onClick={() => window.electronAPI?.minimizeWindow()}
          className="w-8 h-8 flex items-center justify-center text-gray-500 hover:text-white hover:bg-surface-hover rounded transition-all duration-150"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={() => window.electronAPI?.maximizeWindow()}
          className="w-8 h-8 flex items-center justify-center text-gray-500 hover:text-white hover:bg-surface-hover rounded transition-all duration-150"
        >
          <Square className="w-3 h-3" />
        </button>
        <button
          onClick={() => window.electronAPI?.closeWindow()}
          className="w-8 h-8 flex items-center justify-center text-gray-500 hover:text-white hover:bg-red-500/80 rounded transition-all duration-150"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
