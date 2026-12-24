import type {ReactNode} from "react";

export function FolderIcon() {
  return (
    <Icon label="Kategorie">
      <path d="M3 6.5a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2v8.5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
    </Icon>
  );
}

export function AreaIcon() {
  return (
    <Icon label="Bereich">
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="3" />
    </Icon>
  );
}

function Icon({ label, children }: { label: string; children: ReactNode }) {
  return (
    <svg className="node-icon" viewBox="0 0 24 24" role="img" aria-label={label} fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinejoin="round">
      <title>{label}</title>
      {children}
    </svg>
  );
}
