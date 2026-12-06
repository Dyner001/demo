import { initials } from '../../utils/format.js';

export function Avatar({ name = '', color = 'c1', size = '' }) {
  return (
    <span className={`avatar avatar--${color} ${size ? `avatar--${size}` : ''}`.trim()} aria-hidden="true">
      {initials(name)}
    </span>
  );
}

export function UserCell({ name, sub, color }) {
  return (
    <div className="user-cell">
      <Avatar name={name} color={color} />
      <div style={{ minWidth: 0 }}>
        <span className="cell-title">{name}</span>
        {sub ? <span className="cell-sub">{sub}</span> : null}
      </div>
    </div>
  );
}
