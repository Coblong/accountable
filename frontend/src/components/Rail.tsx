import { Building2, CircleDollarSign, Columns3, LayoutGrid, Users } from "lucide-react";
import { NavLink } from "react-router";
import logo from "../assets/vo-go-logo-paper.svg";

const LINKS = [
  { to: "/", label: "Dashboard", Icon: LayoutGrid, end: true },
  { to: "/pipeline", label: "Pipeline", Icon: Columns3, end: false },
  { to: "/deals", label: "Deals", Icon: CircleDollarSign, end: false },
  { to: "/contacts", label: "Contacts", Icon: Users, end: false },
  { to: "/organisations", label: "Organisations", Icon: Building2, end: false },
];

export function Rail() {
  return (
    <aside className="rail">
      <NavLink to="/" className="rail-logo" aria-label="VOGO CRM, go to the dashboard">
        <img src={logo} alt="VO/GO" />
      </NavLink>
      <nav aria-label="Sections">
        {LINKS.map(({ to, label, Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            aria-label={label}
            className={({ isActive }) => `rail-link${isActive ? " active" : ""}`}
          >
            <Icon size={18} strokeWidth={2} aria-hidden="true" />
            <span aria-hidden="true">{label}</span>
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
