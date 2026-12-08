'use client'

import { useMemo } from 'react'
import { SignIn, SignUp } from '@clerk/nextjs'
import { useTheme, readTokens } from '@/lib/theme'

const TOKENS = ['bg', 'surface', 'surface-2', 'border', 'text', 'muted', 'emerald', 'emerald-text', 'on-emerald', 'down']

// Clerk derives shades from `variables`, so it needs resolved colours,
// not var(--…). Re-read the tokens whenever the theme changes.
function getAppearance(t) {
  const field = { background: t.bg, border: `1px solid ${t.border}`, color: t.text }
  return {
    variables: {
      colorPrimary: t.emerald,
      colorBackground: t.surface,
      colorInputBackground: t.bg,
      colorInputText: t.text,
      colorText: t.text,
      colorTextSecondary: t.muted,
      colorTextOnPrimaryBackground: t['on-emerald'],
      colorNeutral: t.text,
      colorDanger: t.down,
      borderRadius: '0.5rem',
      fontFamily: 'var(--font-hanken), sans-serif',
      fontSize: '14px',
    },
    elements: {
      card: { border: `1px solid ${t.border}`, boxShadow: 'none', background: t.surface },
      headerTitle: { color: t.text, fontFamily: 'var(--font-instrument), serif', fontWeight: '400', fontSize: '1.75rem' },
      headerSubtitle: { color: t.muted },
      formButtonPrimary: { background: t.emerald, color: t['on-emerald'], fontWeight: '600' },
      formFieldLabel: { color: t.text },
      formFieldInput: field,
      footerActionLink: { color: t['emerald-text'] },
      footerActionText: { color: t.muted },
      identityPreviewText: { color: t.text },
      identityPreviewEditButton: { color: t['emerald-text'] },
      dividerLine: { background: t.border },
      dividerText: { color: t.muted },
      socialButtonsBlockButton: field,
      socialButtonsBlockButtonText: { color: t.text },
      alternativeMethodsBlockButton: field,
      otpCodeFieldInput: field,
    },
  }
}

export default function AuthCard({ mode }) {
  const theme = useTheme()
  const appearance = useMemo(
    () => (typeof document === 'undefined' ? undefined : getAppearance(readTokens(TOKENS))),
    // theme is the trigger: tokens change when it does
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [theme]
  )
  const Component = mode === 'sign-up' ? SignUp : SignIn

  return (
    <div className="flex min-h-[70vh] items-center justify-center">
      <Component routing="hash" appearance={appearance} />
    </div>
  )
}
