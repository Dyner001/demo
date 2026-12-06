export function Card({ as: Tag = 'section', pad = false, interactive = false, className = '', children, ...rest }) {
  const classes = ['card', pad ? 'card--pad' : '', interactive ? 'card--interactive' : '', className]
    .filter(Boolean)
    .join(' ');
  return (
    <Tag className={classes} {...rest}>
      {children}
    </Tag>
  );
}

export function CardHead({ title, sub, action, icon: Icon, children }) {
  return (
    <div className="card__head">
      <div>
        {title ? (
          <h3 className="card__title">
            {Icon ? <Icon size={17} className="card__title-icon" aria-hidden="true" /> : null}
            {title}
          </h3>
        ) : null}
        {sub ? <p className="card__sub">{sub}</p> : null}
        {children}
      </div>
      {action ? <div>{action}</div> : null}
    </div>
  );
}

export function Stat({ label, value, icon: Icon, meta, iconTone = '' }) {
  return (
    <div className="card stat">
      <span className="stat__label">{label}</span>
      <span className="stat__value">{value}</span>
      {meta ? <span className="stat__meta">{meta}</span> : null}
      {Icon ? (
        <span className={`stat__icon ${iconTone ? `stat__icon--${iconTone}` : ''}`}>
          <Icon aria-hidden="true" />
        </span>
      ) : null}
    </div>
  );
}

export function SectionHead({ title, sub, action }) {
  return (
    <div className="section-head">
      <div>
        <h2>{title}</h2>
        {sub ? <p>{sub}</p> : null}
      </div>
      {action || null}
    </div>
  );
}
