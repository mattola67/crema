export function GlassPanel({ as: Element = 'div', className = '', children, ...props }) {
  return <Element className={`glass-panel ${className}`} {...props}>{children}</Element>;
}

export function GlassButton({ icon: Icon, children, className = '', ...props }) {
  return (
    <button className={`glass-button ${className}`} {...props}>
      {Icon && <span className="glass-button__icon"><Icon size={16} strokeWidth={1.7} aria-hidden="true" /></span>}
      <span>{children}</span>
    </button>
  );
}

export function GlassIconButton({ icon: Icon, label, active = false, ...props }) {
  return (
    <button className={active ? 'glass-icon is-active' : 'glass-icon'} aria-label={label} title={label} {...props}>
      <Icon size={19} strokeWidth={1.6} aria-hidden="true" />
    </button>
  );
}
