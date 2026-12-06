export function Progress({ value = 0, tone = '', label }) {
  const safe = Math.max(0, Math.min(100, Number(value) || 0));
  return (
    <div
      className="progress"
      role="progressbar"
      aria-valuenow={safe}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label || 'Tiến độ'}
    >
      <div
        className={`progress__bar ${tone ? `progress__bar--${tone}` : ''}`.trim()}
        style={{ width: `${safe}%` }}
      />
    </div>
  );
}

export function ProgressRow({ label, value, tone, meta }) {
  return (
    <div className="progress-row">
      <div className="progress-row__head">
        <span className="progress-row__label">{label}</span>
        <span className="progress-row__value">{value}%</span>
      </div>
      <Progress value={value} tone={tone} label={label} />
      {meta ? <span className="tiny muted">{meta}</span> : null}
    </div>
  );
}

export function ScoreRing({ score, max = 10, label = 'Điểm' }) {
  const pct = max ? Math.max(0, Math.min(100, (score / max) * 100)) : 0;
  return (
    <div className="score-ring" style={{ '--pct': pct }} role="img" aria-label={`${label}: ${score} trên ${max}`}>
      <div className="score-ring__inner">
        <div className="score-ring__value">{score ?? '—'}</div>
        <div className="score-ring__label">{label}</div>
      </div>
    </div>
  );
}
