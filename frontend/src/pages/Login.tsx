import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../auth";

export function LoginPage() {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (mode === "login") {
        await login(email, password);
      } else {
        await register({ email, full_name: fullName, password });
      }
      navigate("/");
    } catch {
      setError("Authentication failed. Please check the details and try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="center-screen">
      <div className="card auth-card">
        <h2 style={{ marginTop: 0 }}>SRV</h2>
        <p className="muted" style={{ marginTop: -6 }}>
          Service Request System
        </p>
        <div className="row" style={{ marginBottom: 14 }}>
          <button
            className={mode === "login" ? "" : "secondary"}
            onClick={() => setMode("login")}
          >
            Sign in
          </button>
          <button
            className={mode === "register" ? "" : "secondary"}
            onClick={() => setMode("register")}
          >
            Register
          </button>
        </div>
        <form className="stack" onSubmit={submit}>
          {mode === "register" && (
            <div>
              <label>Full name</label>
              <input value={fullName} onChange={(e) => setFullName(e.target.value)} required />
            </div>
          )}
          <div>
            <label>Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div>
            <label>Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          {error && <div className="error">{error}</div>}
          <button disabled={busy}>{busy ? "Please wait…" : "Continue"}</button>
        </form>
        <p className="muted" style={{ fontSize: 13, marginBottom: 0 }}>
          Demo accounts (password <code>demo12345</code>): user@demo.io, agent@demo.io,
          manager@demo.io, admin@demo.io
        </p>
      </div>
    </div>
  );
}
