import { useEffect, useRef } from 'react';

function Modal({ title, onClose, children }) {
  const closeRef = useRef(null);

  // Close on Escape, focus the close button when opened
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    closeRef.current?.focus();
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
      >
        {children}
        <button ref={closeRef} type="button" className="btn btn-outline btn-wide" onClick={onClose}>
          Close
        </button>
      </div>
    </div>
  );
}

export default Modal;