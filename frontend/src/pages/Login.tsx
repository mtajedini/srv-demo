import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../auth";
import { useI18n } from "../i18n/i18n";
import { LanguageSwitcher } from "../components/LanguageSwitcher";

export function LoginPage() {
  const { login, register } = useAuth();
  const { t } = useI18n();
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
      setError(t("login.failed"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="center-screen">
      <div className="card auth-card">
        <div className="row" style={{ justifyContent: "space-between", marginBottom: 8 }}>
          <h2 style={{ margin: 0 }}>SRV</h2>
          <LanguageSwitcher />
        </div>
        <p className="muted" style={{ marginTop: -6 }}>
          {t("app.subtitle")}
        </p>
        <div className="row" style={{ marginBottom: 14 }}>
          <button
            className={mode === "login" ? "" : "secondary"}
            onClick={() => setMode("login")}
          >
            {t("login.title")}
          </button>
          <button
            className={mode === "register" ? "" : "secondary"}
            onClick={() => setMode("register")}
          >
            {t("login.register")}
          </button>
        </div>
        <form className="stack" onSubmit={submit}>
          {mode === "register" && (
            <div>
              <label>{t("login.fullName")}</label>
              <input value={fullName} onChange={(e) => setFullName(e.target.value)} required />
            </div>
          )}
          <div>
            <label>{t("login.email")}</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div>
            <label>{t("login.password")}</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          {error && <div className="error">{error}</div>}
          <button disabled={busy}>{busy ? t("login.pleaseWait") : t("login.continue")}</button>
        </form>
        <p className="muted" style={{ fontSize: 13, marginBottom: 0 }}>
          {t("login.demo")}
        </p>
      </div>
    </div>
  );
}
