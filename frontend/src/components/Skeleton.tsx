import type { CSSProperties } from "react";

interface SkeletonProps {
  width?: number | string;
  height?: number | string;
  className?: string;
  style?: CSSProperties;
}

export function Skeleton({ width = "100%", height = 16, className, style }: SkeletonProps) {
  return <div className={`skeleton${className ? ` ${className}` : ""}`} aria-hidden="true" style={{ width, height, ...style }} />;
}

/** Grey rows the shape of a table, for the first load. */
export function TableSkeleton({ rows = 8 }: { rows?: number }) {
  return (
    <div className="table-panel" aria-busy="true" aria-label="Loading">
      <div className="table-tools">
        <Skeleton width={260} height={36} />
      </div>
      <div style={{ padding: "0 18px", display: "flex", flexDirection: "column", gap: 16 }}>
        {Array.from({ length: rows }, (_, i) => (
          <Skeleton key={i} height={24} />
        ))}
      </div>
    </div>
  );
}

export function RecordSkeleton() {
  return (
    <div className="page" aria-busy="true" aria-label="Loading">
      <Skeleton width={260} height={34} />
      <div className="record">
        <div className="panel">
          <Skeleton height={220} />
        </div>
        <div className="panel">
          <Skeleton height={320} />
        </div>
      </div>
    </div>
  );
}
