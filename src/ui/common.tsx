import { useEffect, useRef, type ReactNode } from 'react';
import type { CellStatus } from '../domain/types';
import { STATUS_LABEL, STATUS_SHORT, UI } from '../texts/pl';
import type { Flash } from './store';

export function Modal({ title, children, onClose, footer }: { title: string; children: ReactNode; onClose: () => void; footer?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    const first = ref.current?.querySelector<HTMLElement>('input, select, button, textarea');
    first?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'Tab' && ref.current) {
        const f = [...ref.current.querySelectorAll<HTMLElement>('input:not([disabled]), select, button:not([disabled]), textarea, a[href]')];
        if (!f.length) return;
        if (e.shiftKey && document.activeElement === f[0]) {
          e.preventDefault();
          f[f.length - 1].focus();
        } else if (!e.shiftKey && document.activeElement === f[f.length - 1]) {
          e.preventDefault();
          f[0].focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      prev?.focus?.();
    };
  }, [onClose]);
  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" ref={ref}>
        <h2 id="modal-title">{title}</h2>
        <div className="modal-body">{children}</div>
        <div className="modal-footer">
          {footer}
          <button type="button" className="btn" onClick={onClose}>
            {UI.common.close}
          </button>
        </div>
      </div>
    </div>
  );
}

export function FlashBar({ flash, onClose }: { flash: Flash | null; onClose: () => void }) {
  if (!flash) return <div aria-live="polite" className="sr-only" />;
  const icon = flash.kind === 'ok' ? '✓' : flash.kind === 'warn' ? '⚠' : '✗';
  return (
    <div className={`flash flash-${flash.kind}`} role={flash.kind === 'err' ? 'alert' : 'status'} aria-live="polite">
      <span aria-hidden="true">{icon}</span> <span className="flash-text">{flash.text}</span>
      <button type="button" className="btn btn-small" onClick={onClose} aria-label={UI.common.closeMsg}>
        ×
      </button>
    </div>
  );
}

export function Callout({ kind, title, children }: { kind: 'ok' | 'warn' | 'err' | 'info'; title?: string; children?: ReactNode }) {
  const icon = { ok: '✓', warn: '⚠', err: '✗', info: 'ℹ' }[kind];
  return (
    <div className={`callout callout-${kind}`}>
      <span className="callout-icon" aria-hidden="true">
        {icon}
      </span>
      <div>
        {title && <strong className="callout-title">{title}</strong>}
        {children && <div>{children}</div>}
      </div>
    </div>
  );
}

export function StatusChip({ status }: { status: CellStatus }) {
  return <span className={`chip st-${status}`}>{STATUS_SHORT[status] || '·'} <span className="chip-label">{STATUS_LABEL[status]}</span></span>;
}

export const cls = (...xs: (string | false | null | undefined)[]) => xs.filter(Boolean).join(' ');
