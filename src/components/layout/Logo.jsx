import { Link } from 'react-router-dom';

export function BrandMark({ size = 24 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <path d="M14 22c10 0 14 20 36 20" stroke="#f3d9a4" strokeWidth="4.5" fill="none" strokeLinecap="round" />
      <path d="M14 44c10 0 14-20 36-20" stroke="#ffffff" strokeWidth="4.5" fill="none" strokeLinecap="round" />
      <circle cx="32" cy="32" r="4" fill="#d69a2d" />
    </svg>
  );
}

export function Logo({ to = '/', role, className = '' }) {
  return (
    <Link to={to} className={`brand ${className}`.trim()} aria-label="EconPlay – về trang chủ">
      <span className="brand__mark">
        <BrandMark />
      </span>
      <span>
        Econ<span className="brand__accent">Play</span>
      </span>
      {role ? <span className="brand__role">{role}</span> : null}
    </Link>
  );
}
