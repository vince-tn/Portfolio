export default function Screen({ id, active, label, className = '', children }) {
  return (
    <section id={id} className={`screen ${className}${active ? ' is-active' : ''}`} aria-label={label} inert={!active} tabIndex={-1}>
      {children}
    </section>
  );
}
