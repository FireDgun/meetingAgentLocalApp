import { useState, useCallback, useEffect } from "react";
import { Route, Routes } from "react-router-dom";
import TitleBar from "./components/TitleBar";
import { ToastProvider } from "./components/Toast";
import Home from "./pages/Home";
import RecordingDetail from "./pages/RecordingDetail";
import Settings from "./pages/Settings";
import Login from "./pages/Login";

/**
 * Try to refresh the access token using the refresh token.
 * Returns true if successful, false if user needs to re-login.
 */
async function tryRefreshToken(): Promise<boolean> {
  const refreshToken = localStorage.getItem("refresh_token");
  const apiUrl = localStorage.getItem("api_url") || "http://localhost:8001";
  if (!refreshToken) return false;

  try {
    const res = await fetch(`${apiUrl}/api/v1/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh_token: refreshToken }),
    });

    if (!res.ok) return false;

    const data = await res.json();
    localStorage.setItem("access_token", data.access_token);
    localStorage.setItem("refresh_token", data.refresh_token);

    // Sync new token to main process
    if (window.electronAPI) {
      await window.electronAPI.registerComputer(apiUrl, data.access_token);
    }
    return true;
  } catch {
    return false;
  }
}

export default function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(
    () => !!localStorage.getItem("access_token")
  );

  // When app starts and user is already logged in, refresh the token
  useEffect(() => {
    if (!isLoggedIn) return;

    const syncAuth = async () => {
      const apiUrl = localStorage.getItem("api_url") || "http://localhost:8001";
      const token = localStorage.getItem("access_token");
      if (!token) return;

      // First, sync existing token to main process
      if (window.electronAPI) {
        await window.electronAPI.registerComputer(apiUrl, token);
      }

      // Then try to refresh it (so it's fresh for the entire session)
      const refreshed = await tryRefreshToken();
      if (!refreshed) {
        // Refresh failed — token may be fully expired, force re-login
        localStorage.removeItem("access_token");
        localStorage.removeItem("refresh_token");
        localStorage.removeItem("email");
        setIsLoggedIn(false);
      }
    };

    syncAuth();
  }, [isLoggedIn]);

  const handleLogin = useCallback(() => {
    setIsLoggedIn(true);
  }, []);

  const handleLogout = useCallback(() => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    localStorage.removeItem("email");
    setIsLoggedIn(false);
  }, []);

  if (!isLoggedIn) {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <ToastProvider>
      <div className="h-screen flex flex-col bg-surface-base">
        <TitleBar />
        <div className="flex-1 overflow-auto">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/recording/:id" element={<RecordingDetail />} />
            <Route path="/settings" element={<Settings onLogout={handleLogout} />} />
          </Routes>
        </div>
      </div>
    </ToastProvider>
  );
}

// Export for use in Home.tsx when upload returns 401
export { tryRefreshToken };
