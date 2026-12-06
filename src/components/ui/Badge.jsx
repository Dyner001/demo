import { statusBadge, statusLabel, roleBadgeClass, roleLabel } from '../../utils/format.js';

export function Badge({ tone = 'neutral', dot = false, className = '', children }) {
  return (
    <span className={`badge badge--${tone} ${className}`.trim()}>
      {dot ? <span className="badge__dot" aria-hidden="true" /> : null}
      {children}
    </span>
  );
}

export function StatusBadge({ status }) {
  if (!status) return null;
  return (
    <span className={statusBadge[status] || 'badge badge--neutral'}>
      <span className="badge__dot" aria-hidden="true" />
      {statusLabel[status] || status}
    </span>
  );
}

export function RoleBadge({ role }) {
  if (!role) return null;
  return <span className={roleBadgeClass[role] || 'badge badge--neutral'}>{roleLabel[role] || role}</span>;
}

export function Dot({ tone = 'success' }) {
  return <span className={`status-dot ${tone === 'warn' ? 'status-dot--warn' : ''}`} aria-hidden="true" />;
}
