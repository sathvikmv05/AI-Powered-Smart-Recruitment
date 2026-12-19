import React, { useEffect } from "react";
import { X } from "lucide-react";

export function Modal({ isOpen, onClose, title, children, maxWidth = "640px" }) {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    if (isOpen) {
      document.body.style.overflow = "hidden";
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      document.body.style.overflow = "unset";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label={title}>
      <div 
        className="modal-content panel" 
        style={{ maxWidth, margin: "auto" }} 
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex-between" style={{ padding: "1.1rem 1.4rem", borderBottom: "1px solid var(--border-neutral)" }}>
          <h3 style={{ fontSize: "1.08rem", fontWeight: 750, color: "var(--text-primary)", margin: 0 }}>{title}</h3>
          <button 
            onClick={onClose}
            className="btn btn-ghost btn-sm"
            style={{ width: "30px", height: "30px", padding: 0, borderRadius: "var(--radius-sm)" }}
            aria-label="Close dialog"
          >
            <X size={15} />
          </button>
        </div>
        <div style={{ padding: "1.4rem" }}>
          {children}
        </div>
      </div>
    </div>
  );
}
