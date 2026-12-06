import { Inbox, RotateCcw, AlertTriangle } from 'lucide-react';
import { Button } from './Button.jsx';

export function Loading({ label = 'Đang tải dữ liệu…' }) {
  return (
    <div className="loading-block" role="status">
      <span className="spinner spinner--lg" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

export function EmptyState({ icon: Icon = Inbox, title = 'Chưa có dữ liệu', text, action }) {
  return (
    <div className="empty">
      <span className="empty__icon">
        <Icon aria-hidden="true" />
      </span>
      <span className="empty__title">{title}</span>
      {text ? <p className="empty__text">{text}</p> : null}
      {action ? <div style={{ marginTop: '0.5rem' }}>{action}</div> : null}
    </div>
  );
}

export function ErrorState({ error, onRetry, compact = false }) {
  return (
    <div className="empty" role="alert">
      <span className="empty__icon" style={{ background: 'var(--danger-soft)', color: 'var(--danger)' }}>
        <AlertTriangle aria-hidden="true" />
      </span>
      <span className="empty__title">Không tải được dữ liệu</span>
      <p className="empty__text">
        {error?.message || 'Đã có lỗi xảy ra. Vui lòng thử lại.'}
      </p>
      {onRetry && !compact ? (
        <Button size="sm" variant="soft" icon={RotateCcw} onClick={onRetry} style={{ marginTop: '0.5rem' }}>
          Thử lại
        </Button>
      ) : null}
    </div>
  );
}

export function AsyncState({ loading, error, onRetry, children, label }) {
  if (loading) return <Loading label={label} />;
  if (error) return <ErrorState error={error} onRetry={onRetry} />;
  return children;
}

export function SkeletonCard() {
  return (
    <div className="card card--pad" aria-hidden="true">
      <div className="skeleton skeleton--title" />
      <div className="skeleton skeleton--line" />
      <div className="skeleton skeleton--line" />
      <div className="skeleton skeleton--line short" />
    </div>
  );
}
