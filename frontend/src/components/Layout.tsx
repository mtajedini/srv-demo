import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../auth";
import { useI18n } from "../i18n/i18n";
import { LanguageSwitcher } from "./LanguageSwitcher";

const linkClass = ({ isActive }: { isActive: boolean }) =>
  isActive ? "active" : undefined;

export function Layout() {
  const { user, logout } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();

  if (!user) return null;

  const nav = [
    { to: "/requests", label: t("nav.requests"), show: true },
    { to: "/requests/new", label: t("nav.newRequest"), show: user.role === "requester" },
    { to: "/dashboard", label: t("nav.dashboard"), show: user.role !== "requester" },
    { to: "/admin", label: t("nav.admin"), show: user.role === "admin" },
  ].filter((item) => item.show);

  return (
    <>
      <header className="topbar">
        <span className="brand">SRV</span>
        <nav>
          {nav.map((item) => (
            <NavLink key={item.to} to={item.to} className={linkClass}>
              {item.label}
            </NavLink>
          ))}
        </nav>
        <span className="spacer" />
        <LanguageSwitcher />
        <span className="muted">
          {user.full_name} · <span className="badge">{t(`role.${user.role}`)}</span>
        </span>
        <button
          className="secondary"
          onClick={() => {
            logout();
            navigate("/login");
          }}
        >
          {t("common.signOut")}
        </button>
      </header>
      <main className="layout">
        <Outlet />
      </main>
    </>
  );
}
