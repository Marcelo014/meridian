'use client'

import { useCallback, useEffect, useId, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useFocusTrap } from '@/lib/useFocusTrap'

/**
 * Shared dialog shell: overlay, panel, enter/exit animation, scroll lock,
 * focus trap, Esc and overlay click to close (unless `locked`).
 * `children` may be a function receiving { titleId }.
 */
export default function Modal({ open, onClose, locked = false, maxWidth = 'max-w-md', align = 'center', children }) {
  return (
    <AnimatePresence>
      {open && (
        <ModalPanel onClose={onClose} locked={locked} maxWidth={maxWidth} align={align}>
          {children}
        </ModalPanel>
      )}
    </AnimatePresence>
  )
}

function ModalPanel({ onClose, locked, maxWidth, align, children }) {
  const panelRef = useRef(null)
  const titleId = useId()
  const lockedRef = useRef(locked)
  const onCloseRef = useRef(onClose)
  useEffect(() => {
    lockedRef.current = locked
    onCloseRef.current = onClose
  })

  const handleEscape = useCallback(() => {
    if (!lockedRef.current) onCloseRef.current()
  }, [])
  useFocusTrap(panelRef, true, handleEscape)

  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [])

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.15 }}
      className={`fixed inset-0 z-[60] flex justify-center p-4 overflow-y-auto ${align === 'top' ? 'items-start' : 'items-center'}`}
      style={{ background: 'var(--overlay)' }}
      onClick={() => {
        if (!locked) onClose()
      }}>
      <motion.div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        initial={{ opacity: 0, scale: 0.97, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 8 }}
        transition={{ duration: 0.18, ease: 'easeOut' }}
        className={`rounded-xl p-6 w-full ${maxWidth} ${align === 'top' ? 'my-8' : ''}`}
        style={{ background: 'var(--surface)', border: '1px solid var(--border)', boxShadow: '0 24px 48px var(--shadow)' }}
        onClick={e => e.stopPropagation()}>
        {typeof children === 'function' ? children({ titleId }) : children}
      </motion.div>
    </motion.div>
  )
}
