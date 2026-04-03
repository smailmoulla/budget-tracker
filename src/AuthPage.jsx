import { useState } from "react";
import { signIn, signUp } from "./api";

// ── Config ─────────────────────────────────────────────────────────────────
const TABS = [
  { id: "login",    label: "Sign in" },
  { id: "register", label: "Register" },
];

// ── Small reusables ────────────────────────────────────────────────────────
function Field({ label, type = "text", value, onChange, error }) {
  return (
    <div className="mb-4">
      <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1">
        {label}
      </label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-4 py-2.5 rounded-lg bg-gray-950 border border-gray-700 text-gray-100
                   text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/30
                   transition"
      />
      {error && <p className="text-red-400 text-xs mt-1">{error}</p>}
    </div>
  );
}

function SuccessMessage({ icon, title, subtitle }) {
  return (
    <div className="text-center py-4">
      <div className="text-4xl mb-3">{icon}</div>
      <p className="font-bold text-lg mb-1">{title}</p>
      <p className="text-gray-400 text-sm">{subtitle}</p>
    </div>
  );
}

function SubmitButton({ loading, onClick, label }) {
  return (
    <button
      onClick={onClick}
      disabled={loading}
      className="w-full py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60
                 text-white text-sm font-bold tracking-wide transition mt-1"
    >
      {loading ? "Please wait…" : `${label} →`}
    </button>
  );
}

// ── Forms ──────────────────────────────────────────────────────────────────
function LoginForm() {
  const [fields, setFields] = useState({ email: "", password: "" });
  const [errors, setErrors]   = useState({});
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState("");

  const set = (key) => (val) => setFields((f) => ({ ...f, [key]: val }));

  const validate = () => {
    const e = {};
    if (!fields.email.includes("@")) e.email = "Enter a valid email";
    if (fields.password.length < 6)  e.password = "At least 6 characters";
    return e;
  };

  const handleSubmit = async () => {
    const e = validate();
    if (Object.keys(e).length) return setErrors(e);
    setErrors({});
    setApiError("");
    setLoading(true);
    try {
      await signIn(fields.email, fields.password);
      // App.jsx listens to onAuthStateChange and will switch to Dashboard automatically
    } catch (err) {
      setApiError(err.message ?? "Sign-in failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Field label="Email"    type="email"    value={fields.email}    onChange={set("email")}    error={errors.email} />
      <Field label="Password" type="password" value={fields.password} onChange={set("password")} error={errors.password} />
      <div className="text-right mb-3 -mt-2">
        <span className="text-xs text-indigo-400 cursor-pointer hover:underline">Forgot password?</span>
      </div>
      {apiError && <p className="text-red-400 text-xs mb-3 text-center">{apiError}</p>}
      <SubmitButton loading={loading} onClick={handleSubmit} label="Sign in" />
    </>
  );
}

function RegisterForm() {
  const [fields, setFields] = useState({ name: "", email: "", password: "" });
  const [errors, setErrors]   = useState({});
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [apiError, setApiError] = useState("");

  const set = (key) => (val) => setFields((f) => ({ ...f, [key]: val }));

  const validate = () => {
    const e = {};
    if (fields.name.trim().length < 2) e.name = "Enter your full name";
    if (!fields.email.includes("@"))   e.email = "Enter a valid email";
    if (fields.password.length < 8)    e.password = "At least 8 characters";
    return e;
  };

  const handleSubmit = async () => {
    const e = validate();
    if (Object.keys(e).length) return setErrors(e);
    setErrors({});
    setApiError("");
    setLoading(true);
    try {
      await signUp(fields.email, fields.password, fields.name);
      setSuccess(true);
    } catch (err) {
      setApiError(err.message ?? "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (success)
    return (
      <SuccessMessage
        icon="🎉"
        title="Account created!"
        subtitle="Check your inbox to verify your email, then sign in."
      />
    );

  return (
    <>
      <Field label="Full Name" value={fields.name}     onChange={set("name")}     error={errors.name} />
      <Field label="Email"     type="email"     value={fields.email}    onChange={set("email")}    error={errors.email} />
      <Field label="Password"  type="password"  value={fields.password} onChange={set("password")} error={errors.password} />
      {apiError && <p className="text-red-400 text-xs mb-3 text-center">{apiError}</p>}
      <SubmitButton loading={loading} onClick={handleSubmit} label="Create account" />
      <p className="text-center text-xs text-gray-500 mt-3">
        By signing up you agree to our{" "}
        <span className="text-indigo-400 cursor-pointer hover:underline">Terms</span> &amp;{" "}
        <span className="text-indigo-400 cursor-pointer hover:underline">Privacy Policy</span>.
      </p>
    </>
  );
}

// ── Header ─────────────────────────────────────────────────────────────────
function Header({ onTabSwitch }) {
  return (
    <header className="sticky top-0 z-50 flex items-center justify-between px-10 h-16
                       border-b border-gray-800 bg-gray-950/90 backdrop-blur">
      <a href="#" className="flex items-center gap-2 no-underline">
        <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center
                        text-white text-sm font-black">
          💰
        </div>
        <span className="text-gray-100 font-bold text-sm">BudgetTracker</span>
      </a>

      <div className="flex gap-2">
        <button onClick={() => onTabSwitch("login")}
          className="px-4 py-1.5 rounded-lg border border-gray-700 text-gray-200 text-sm hover:bg-gray-800 transition">
          Sign in
        </button>
        <button onClick={() => onTabSwitch("register")}
          className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold transition">
          Get started
        </button>
      </div>
    </header>
  );
}

// ── Root ───────────────────────────────────────────────────────────────────
export default function AuthPage() {
  const [tab, setTab] = useState("login");

  const cardMeta = {
    login:    { title: "Welcome back",    sub: "Sign in to continue to BudgetTracker" },
    register: { title: "Create account", sub: "Start your free journey today" },
  };

  const switchPrompt = {
    login:    { text: "No account yet?",   link: "Register",  target: "register" },
    register: { text: "Already have one?", link: "Sign in",   target: "login" },
  };

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100 flex flex-col font-sans">
      <Header onTabSwitch={setTab} />

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="absolute w-96 h-96 rounded-full bg-indigo-600/10 blur-3xl pointer-events-none" />

        <div className="relative w-full max-w-sm bg-gray-900 border border-gray-800 rounded-2xl p-8 shadow-2xl">

          {/* Tabs */}
          <div className="flex bg-gray-950 rounded-xl p-1 mb-6 border border-gray-800">
            {TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`flex-1 py-2 rounded-lg text-sm font-semibold transition ${
                  tab === t.id
                    ? "bg-indigo-600 text-white shadow"
                    : "text-gray-500 hover:text-gray-300"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Card header */}
          <div className="text-center mb-6">
            <h1 className="text-2xl font-bold tracking-tight">{cardMeta[tab].title}</h1>
            <p className="text-gray-400 text-sm mt-1">{cardMeta[tab].sub}</p>
          </div>

          {tab === "login" ? <LoginForm /> : <RegisterForm />}

          <p className="text-center text-xs text-gray-500 mt-5">
            {switchPrompt[tab].text}{" "}
            <span
              className="text-indigo-400 cursor-pointer hover:underline font-semibold"
              onClick={() => setTab(switchPrompt[tab].target)}
            >
              {switchPrompt[tab].link}
            </span>
          </p>
        </div>
      </main>
    </div>
  );
}
