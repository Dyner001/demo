import { numInt, pct } from '../../utils/format.js';

export function BarChart({ data, unit = 'bài', height = 150, tone = '' }) {
  const max = Math.max(1, ...data.map((d) => d.count ?? d.value ?? 0));
  return (
    <div className="bars" style={{ height }} role="img" aria-label={data.map((d) => `${d.label}: ${d.count ?? d.value}`).join(', ')}>
      {data.map((item) => {
        const value = item.count ?? item.value ?? 0;
        const h = Math.max(3, (value / max) * 78);
        return (
          <div className="bar-col" key={item.label}>
            <span className="bar-col__value">{value}</span>
            <span
              className={`bar-col__bar ${tone === 'muted' ? 'bar-col__bar--muted' : ''}`.trim()}
              style={{ height: `${h}%` }}
            />
            <span className="bar-col__label">{item.label}</span>
          </div>
        );
      })}
    </div>
  );
}

const DEFAULT_COLORS = ['var(--brand)', 'var(--info)', 'var(--accent)', 'var(--danger)', '#7c5cbf'];

export function DonutChart({ segments, centerValue, centerLabel = 'tổng', size = 150 }) {
  const total = segments.reduce((sum, s) => sum + s.value, 0) || 1;
  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;
  return (
    <div className="donut-wrap">
      <svg className="donut" viewBox="0 0 120 120" role="img" aria-label={segments.map((s) => `${s.label}: ${s.value}`).join(', ')}>
        <circle cx="60" cy="60" r={radius} fill="none" stroke="#ece7da" strokeWidth="14" />
        {segments.map((segment, index) => {
          const length = (segment.value / total) * circumference;
          const dash = `${Math.max(0, length - 2)} ${circumference}`;
          const el = (
            <circle
              key={segment.label}
              className="donut__seg"
              cx="60"
              cy="60"
              r={radius}
              fill="none"
              stroke={segment.color || DEFAULT_COLORS[index % DEFAULT_COLORS.length]}
              strokeWidth="14"
              strokeDasharray={dash}
              strokeDashoffset={-offset}
              transform="rotate(-90 60 60)"
              strokeLinecap="butt"
            />
          );
          offset += length;
          return el;
        })}
        <text x="60" y="58" textAnchor="middle" className="donut__center">
          {centerValue ?? numInt(total)}
        </text>
        <text x="60" y="72" textAnchor="middle" className="donut__center-sub">
          {centerLabel}
        </text>
      </svg>
      <div className="donut-legend">
        {segments.map((segment, index) => (
          <div className="donut-legend__row" key={segment.label}>
            <span
              className="donut-legend__swatch"
              style={{ background: segment.color || DEFAULT_COLORS[index % DEFAULT_COLORS.length] }}
            />
            <span>{segment.label}</span>
            <span className="donut-legend__value">
              {segment.value} <span className="muted small">({pct((segment.value / total) * 100)})</span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
