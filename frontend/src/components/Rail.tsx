import { Building2, CircleDollarSign, Columns3, LayoutGrid, Users } from "lucide-react";
import { NavLink } from "react-router";
import { useToday } from "../api/queries";
import logo from "../assets/vo-go-logo-paper.svg";
import { sidebarDate } from "../lib/dates";

const LINKS = [
  { to: "/", label: "Dashboard", Icon: LayoutGrid, end: true },
  { to: "/pipeline", label: "Pipeline", Icon: Columns3, end: false },
  { to: "/deals", label: "Deals", Icon: CircleDollarSign, end: false },
  { to: "/contacts", label: "Contacts", Icon: Users, end: false },
  { to: "/organisations", label: "Organisations", Icon: Building2, end: false },
];

/** The ink sidebar: logo, the five sections, and today's date from the server. */
export function Rail() {
  const today = useToday();
  return (
    <aside className="rail">
      <NavLink to="/" className="rail-logo" aria-label="VOGO CRM, go to the dashboard">
        <img src={logo} alt="VO/GO" />
      </NavLink>
      <nav aria-label="Sections">
        {LINKS.map(({ to, label, Icon, end }) => (
          <NavLink key={to} to={to} end={end} className={({ isActive }) => `rail-link${isActive ? " active" : ""}`}>
            <Icon size={17} strokeWidth={2} aria-hidden="true" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
      {today && (
        <p className="rail-today" data-testid="sidebar-today">
          Today
          <span className="figure">{sidebarDate(today)}</span>
        </p>
      )}
    </aside>
  );
}
