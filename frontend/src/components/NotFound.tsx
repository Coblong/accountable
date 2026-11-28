import { Link } from "react-router";

/** "This deal doesn't exist any more." with a link back to its table. */
export function NotFound({ what, to, listLabel }: { what: string; to: string; listLabel: string }) {
  return (
    <div className="page">
      <div className="panel not-found">
        <h1 style={{ fontSize: 20, fontWeight: 800 }}>This {what} doesn't exist any more.</h1>
        <p className="muted">It may have been deleted.</p>
        <Link to={to}>Back to {listLabel}</Link>
      </div>
    </div>
  );
}

export function LoadError({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="page">
      <div className="panel not-found">
        <h1 style={{ fontSize: 20, fontWeight: 800 }}>Couldn't load this page.</h1>
        <p className="muted">Check that the app is still running, then try again.</p>
        <button type="button" className="btn" onClick={onRetry}>
          Try again
        </button>
      </div>
    </div>
  );
}
