import { useId, useLayoutEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

interface MemberDialogProps {
  title: string;
  onDismiss: () => void;
  children: ReactNode;
}

export function MemberDialog({title, onDismiss, children}: MemberDialogProps) {
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    const element = dialog.current;
    if (!element) return;
    element.showModal();
    element.querySelector<HTMLElement>('[data-member-initial-focus]')?.focus({preventScroll: true});
    return () => element.close();
  }, []);

  return <dialog ref={dialog} aria-labelledby={titleId} className="member-dialog"
    onCancel={event => { event.preventDefault(); onDismiss(); }}>
    <div className="member-card-heading member-dialog-heading">
      <h2 id={titleId}>{title}</h2>
      <button type="button" className="member-icon-button" aria-label="Fechar" onClick={onDismiss}><X size={19} /></button>
    </div>
    {children}
  </dialog>;
}
