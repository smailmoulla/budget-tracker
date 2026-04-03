import { useState, useEffect } from "react";
import { getSession, onAuthStateChange } from "./api";
import AuthPage from "./AuthPage";
import DashboardPage from "./DashboardPage";

export default function App() {
  const [session, setSession] = useState(undefined); // undefined = loading

  useEffect(() => {
    // Check for existing session on mount
    getSession().then(setSession);

    // Listen for login / logout events
    const { data: { subscription } } = onAuthStateChange(setSession);
    return () => subscription.unsubscribe();
  }, []);

  // Still loading session from Supabase
  if (session === undefined) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <div className="text-gray-600 text-sm">Loading…</div>
      </div>
    );
  }

  return session ? <DashboardPage session={session} /> : <AuthPage />;
}
