'use client'

import { useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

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
  // Lock body scroll when modal is open
  useEffect(() => {
    if (open) {
      const prev = document.body.style.overflow
      document.body.style.overflow = 'hidden'
      return () => {
        document.body.style.overflow = prev
      }
    }
  }, [open])

  // ESC to close
  useEffect(() => {
    if (!open) return
    function onKey(e) {
      if (e.key === 'Escape' && !confirmDisabled) onCancel()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, confirmDisabled, onCancel])

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: 'rgba(0, 0, 0, 0.6)' }}
          onClick={() => {
            if (!confirmDisabled) onCancel()
          }}>
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ duration: 0.15 }}
            className="rounded-xl p-6 max-w-md w-full"
            style={{
              background: 'var(--surface)',
              border: '1px solid var(--border)',
            }}
            onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-bold mb-2">{title}</h3>
            <p className="text-sm mb-6" style={{ color: 'var(--text-muted)' }}>
              {message}
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                onClick={onCancel}
                disabled={confirmDisabled}
                className="px-4 py-2 rounded-lg text-sm font-semibold transition-colors"
                style={{
                  background: 'transparent',
                  color: 'var(--text)',
                  border: '1px solid var(--border)',
                  opacity: confirmDisabled ? 0.4 : 1,
                  cursor: confirmDisabled ? 'not-allowed' : 'pointer',
                }}>
                {cancelLabel}
              </button>
              <button
                onClick={onConfirm}
                disabled={confirmDisabled}
                className="px-4 py-2 rounded-lg text-sm font-semibold transition-colors"
                style={{
                  background: destructive ? '#dc2626' : 'var(--accent)',
                  color: 'white',
                  opacity: confirmDisabled ? 0.4 : 1,
                  cursor: confirmDisabled ? 'not-allowed' : 'pointer',
                }}>
                {confirmLabel}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}