import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";

interface Props {
  title: string;
  back?: { to: string; label: string };
  beside?: ReactNode;
  sub?: ReactNode;
  actions?: ReactNode;
}

export function PageHeader({ title, back, beside, sub, actions }: Props) {
  return (
    <header>
      {back && (
        <Link to={back.to} className="back-link">
          <ArrowLeft size={14} aria-hidden="true" />
          {back.label}
        </Link>
      )}
      <div className="page-head">
        <div>
          <div className="page-title-row">
            <h1>{title}</h1>
            {beside}
          </div>
          {sub && <div className="sub">{sub}</div>}
        </div>
        {actions && <div className="page-actions">{actions}</div>}
      </div>
    </header>
  );
}
