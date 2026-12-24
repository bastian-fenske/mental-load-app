import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import { useEscape } from "./useEscape";

/** Asks before an action is carried out. */
export function ConfirmDialog({ title, message, confirmLabel, onConfirm, onClose }: {
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const confirm = (): void => {
    onClose();
    onConfirm();
  };

  return (
    <MessageDialog title={title} message={message} onClose={onClose}>
      <button type="button" className="btn primary" onClick={confirm}>{confirmLabel}</button>
      <button type="button" className="btn" autoFocus onClick={onClose}>Abbrechen</button>
    </MessageDialog>
  );
}

/** Tells the user something that needs no decision. */
export function NoticeDialog({ title, message, onClose }: { title: string; message: string; onClose: () => void }) {
  return (
    <MessageDialog title={title} message={message} onClose={onClose}>
      <button type="button" className="btn primary" autoFocus onClick={onClose}>OK</button>
    </MessageDialog>
  );
}

/** Rendered into the body, so it lies above the dialog or menu that opened it. */
function MessageDialog({ title, message, onClose, children }: {
  title: string;
  message: string;
  onClose: () => void;
  children: ReactNode;
}) {
  useEscape(onClose);

  return createPortal(
    // React events bubble out of a portal: a click must not reach the backdrop of an underlying dialog.
    <div className="backdrop" onClick={e => { e.stopPropagation(); onClose(); }}>
      <div className="dialog" role="alertdialog" aria-label={title} onClick={e => e.stopPropagation()}>
        <header>
          <h2>{title}</h2>
        </header>
        <p>{message}</p>
        <div className="row">{children}</div>
      </div>
    </div>,
    document.body,
  );
}
