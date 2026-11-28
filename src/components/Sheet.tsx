import { useEffect, useRef, type ReactNode } from 'react';
import { CloseIcon } from './Icons';

/** Bottom sheet popup over a light scrim. Esc or a scrim click closes it. */
export function Sheet({ label, onClose, children }: { label: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    return () => prev?.focus?.();
  }, []);

  return (
    <div className="sheet-layer">
      <button type="button" className="sheet-scrim" aria-label="Close" tabIndex={-1} onClick={onClose} />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        className="sheet glass"
        onKeyDown={(e) => e.key === 'Escape' && onClose()}
      >
        <div className="sheet__grabber" />
        {children}
      </div>
    </div>
  );
}

export function SheetHeader({ title, onClose }: { title: string; onClose: () => void }) {
  return (
    <div className="row">
      <h2 className="sheet__title">{title}</h2>
      <button type="button" aria-label="Close" className="icon-btn icon-btn--md glass" onClick={onClose}>
        <CloseIcon />
      </button>
    </div>
  );
}
