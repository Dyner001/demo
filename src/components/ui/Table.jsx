export function TableWrap({ children, caption }) {
  return (
    <div className="table-wrap">
      <table className="table">
        {caption ? <caption className="sr-only">{caption}</caption> : null}
        {children}
      </table>
    </div>
  );
}

export function PageHeader({ eyebrow, title, sub, actions, serif = false }) {
  return (
    <header className={`page-head ${serif ? 'page-head--serif' : ''}`.trim()}>
      <div className="page-head__text">
        {eyebrow ? <span className="eyebrow">{eyebrow}</span> : null}
        <h1>{title}</h1>
        {sub ? <p className="page-head__sub">{sub}</p> : null}
      </div>
      {actions ? <div className="page-head__actions">{actions}</div> : null}
    </header>
  );
}
