import { useId } from 'react';

/** Label + input + hint/error wiring for forms. `as` can be 'input', 'select' or 'textarea'. */
export default function Field({ label, error, hint, as: Tag = 'input', children, className = '', ...props }) {
  const id = useId();
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  const cls = Tag === 'select' ? 'select' : Tag === 'textarea' ? 'textarea' : 'input';
  return (
    <div className="field">
      <label className="field__label" htmlFor={id}>{label}</label>
      <Tag id={id} className={`${cls} ${className}`.trim()} aria-invalid={error ? 'true' : undefined} aria-describedby={describedBy} {...props}>
        {children}
      </Tag>
      {hint && !error && <p className="field__hint" id={`${id}-hint`}>{hint}</p>}
      {error && <p className="field__error" id={`${id}-error`} role="alert">{error}</p>}
    </div>
  );
}
