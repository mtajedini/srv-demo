import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../auth";

const linkClass = ({ isActive }: { isActive: boolean }) =>
  isActive ? "active" : undefined;

export function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  if (!user) return null;

  const nav = [
    { to: "/requests", label: "Requests", show: true },
    { to: "/requests/new", label: "New request", show: user.role === "requester" },
    { to: "/dashboard", label: "Dashboard", show: user.role !== "requester" },
    { to: "/admin", label: "Admin", show: user.role === "admin" },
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
        <span className="muted">
          {user.full_name} · <span className="badge">{user.role}</span>
        </span>
        <button
          className="secondary"
          onClick={() => {
            logout();
            navigate("/login");
          }}
        >
          Sign out
        </button>
      </header>
      <main className="layout">
        <Outlet />
      </main>
    </>
  );
}
