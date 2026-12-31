import React, { useEffect, useRef } from 'react';
import { UiSprite } from './UiSprite';

interface ConfirmModalProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  open,
  title,
  message,
  confirmLabel,
  cancelLabel = 'Keep it',
  destructive = false,
  busy = false,
  onConfirm,
  onCancel,
}) => {
  const cancelRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;
    cancelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[1300] flex items-center justify-center bg-[#2B2118]/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
      onClick={onCancel}
    >
      <div
        className="pixel-card-lg w-full max-w-sm p-5 animate-sheet-rise"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#D8CFC2]">
          <h2
            id="confirm-modal-title"
            className="font-sans text-[18px] font-semibold leading-snug tracking-[-0.02em] text-[#2B2118]"
          >
            {title}
          </h2>
          <button
            type="button"
            aria-label="Close confirmation"
            onClick={onCancel}
            className="pixel-btn bg-[#FFF7EF] p-1.5 cursor-pointer"
          >
            <UiSprite name="close" size={14} />
          </button>
        </div>
        <p className="mt-3 font-sans text-sm leading-relaxed text-[#5C4B3B]">{message}</p>
        <div className="mt-5 flex items-center justify-end gap-2.5">
          <button
            ref={cancelRef}
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="pixel-btn bg-[#F5ECE0] hover:bg-[#EFE2D2] px-4 py-2 font-pixel text-[11px] text-[#2B2118] cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className={`pixel-btn px-4 py-2 font-pixel text-[11px] text-[#FFF7EF] cursor-pointer ${
              destructive ? 'bg-[#C96A4B] hover:bg-[#A64F34]' : 'bg-[#6F8F6B] hover:bg-[#52704E]'
            }`}
          >
            {busy ? 'Working...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
