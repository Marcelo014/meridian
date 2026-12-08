'use client'

import Modal from '@/app/components/ui/Modal'

export default function ConfirmModal({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  confirmDisabled = false,
  destructive = false,
  onConfirm,
  onCancel,
}) {
  return (
    <Modal open={open} onClose={onCancel} locked={confirmDisabled}>
      {({ titleId }) => (
        <>
          <h2 id={titleId} className="font-serif text-2xl mb-2">{title}</h2>
          <p className="text-sm mb-6" style={{ color: 'var(--muted)' }}>
            {message}
          </p>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onCancel}
              disabled={confirmDisabled}
              className="btn-ghost px-4 py-2 rounded-lg text-sm font-semibold"
              style={{ opacity: confirmDisabled ? 0.4 : 1 }}>
              {cancelLabel}
            </button>
            <button
              type="button"
              onClick={onConfirm}
              disabled={confirmDisabled}
              className="px-4 py-2 rounded-lg text-sm font-semibold"
              style={{
                background: destructive ? 'var(--down)' : 'var(--emerald)',
                color: destructive ? 'var(--bg)' : 'var(--on-emerald)',
                opacity: confirmDisabled ? 0.4 : 1,
              }}>
              {confirmLabel}
            </button>
          </div>
        </>
      )}
    </Modal>
  )
}
