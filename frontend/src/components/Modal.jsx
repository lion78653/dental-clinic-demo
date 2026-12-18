import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle } from 'lucide-react';

// Locks the page behind a dialog without making it jump sideways
export const useScrollLock = (locked) => {
  useEffect(() => {
    if (!locked) return undefined;
    const html = document.documentElement;
    const body = document.body;
    const prevOverflow = html.style.overflow;
    const prevPadding = body.style.paddingRight;
    const scrollbar = window.innerWidth - html.clientWidth;
    html.style.overflow = 'hidden';
    if (scrollbar > 0) body.style.paddingRight = `${scrollbar}px`;
    return () => {
      html.style.overflow = prevOverflow;
      body.style.paddingRight = prevPadding;
    };
  }, [locked]);
};

const DEFAULT_PANEL =
  'w-full md:max-w-3xl h-[92dvh] md:h-auto md:max-h-[90dvh] bg-white rounded-t-3xl md:rounded-3xl shadow-xl flex flex-col overflow-hidden';

// A dialog attached straight to the page, so nothing in the page layout can affect how it covers the screen.
// On a phone it slides up as a sheet; on larger screens it is a centred card.
export const Modal = ({ open, onClose, labelledBy, children, panelClassName, panelRef }) => {
  useScrollLock(open);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-end md:items-center justify-center bg-black/40 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        onClick={(e) => e.stopPropagation()}
        className={`${panelClassName || DEFAULT_PANEL} animate-in slide-in-from-bottom-4 duration-200`}
      >
        {children}
      </div>
    </div>,
    document.body
  );
};

// The in-page replacement for the browser's "Are you sure?" popup
export const ConfirmDialog = ({ open, title, message, confirmLabel = 'Delete', busy = false, onConfirm, onCancel }) => (
  <Modal
    open={open}
    onClose={busy ? () => {} : onCancel}
    labelledBy="confirm-title"
    panelClassName="w-full md:max-w-md bg-white rounded-t-3xl md:rounded-3xl shadow-xl"
  >
    <div className="p-5 sm:p-6 space-y-5">
      <div className="flex items-start gap-3">
        <span className="flex-shrink-0 w-10 h-10 rounded-full bg-red-50 text-red-600 flex items-center justify-center">
          <AlertTriangle className="w-5 h-5" />
        </span>
        <div className="min-w-0">
          <h3 id="confirm-title" className="font-serif text-lg font-bold text-[#1F2937] break-words">{title}</h3>
          {message && <p className="text-sm text-[#4B5563] mt-1">{message}</p>}
        </div>
      </div>
      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          disabled={busy}
          className="bg-white border border-[#D5CFBF] hover:bg-[#FAF8F4] text-[#4B5563] px-5 py-2.5 rounded-xl text-sm font-bold disabled:opacity-60"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={busy}
          data-testid="confirm-dialog-confirm"
          className="bg-red-600 hover:bg-red-700 text-white px-5 py-2.5 rounded-xl text-sm font-bold disabled:opacity-60"
        >
          {busy ? 'Deleting...' : confirmLabel}
        </button>
      </div>
    </div>
  </Modal>
);