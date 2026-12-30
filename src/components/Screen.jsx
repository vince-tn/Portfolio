export default function Screen({ id, label, className = '', children }) {
  return (
    <section id={id} className={`screen ${className}`} aria-label={label} tabIndex={-1}>
      {children}
    </section>
  );
}
