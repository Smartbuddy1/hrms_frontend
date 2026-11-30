import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

export default function CriteriaDialog({ children, onClose }) {
  const dialog = useRef(null);
  useEffect(() => {
    const previous = document.activeElement;
    dialog.current?.querySelector('button')?.focus();
    return () => previous?.focus();
  }, []);
  function keyDown(event) {
    if (event.key === 'Escape') { event.preventDefault(); onClose(); }
    if (event.key !== 'Tab') return;
    const controls = [...dialog.current.querySelectorAll('button, input, select, textarea, a[href], [tabindex="0"]')]
      .filter(element => !element.disabled && element.getClientRects().length);
    const first = controls[0], last = controls.at(-1);
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
  }
  return createPortal(<div className="rm-dialog-overlay" onKeyDown={keyDown}>
    <section ref={dialog} role="dialog" aria-modal="true" aria-label="Configure Criteria" className="rm-dialog resume-matching">
      <div className="rm-dialog-header"><h2>Position criteria</h2><button type="button" className="hrms-icon" aria-label="Close criteria" onClick={onClose}><X size={22}/></button></div>
      <div className="rm-dialog-body">{children}</div>
    </section>
  </div>, document.body);
}
