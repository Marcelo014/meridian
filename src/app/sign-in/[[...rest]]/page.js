'use client'

import { SignIn } from '@clerk/nextjs'
import { useEffect, useState } from 'react'

function getAppearance(light) {
  return {
    variables: {
      colorPrimary: light ? '#059669' : '#34d399',
      colorBackground: light ? '#ffffff' : '#161616',
      colorInputBackground: light ? '#f9fafb' : '#0e0e0e',
      colorInputText: light ? '#111827' : '#f4f4f5',
      colorText: light ? '#111827' : '#f4f4f5',
      colorTextSecondary: light ? '#6b7280' : '#71717a',
      colorNeutral: light ? '#6b7280' : '#f4f4f5',
      colorDanger: '#f87171',
      borderRadius: '0.5rem',
      fontFamily: 'Inter, sans-serif',
      fontSize: '14px',
    },
    elements: {
      card: {
        border: light ? '1px solid #e5e7eb' : '1px solid #2a2a2a',
        boxShadow: 'none',
        background: light ? '#ffffff' : '#161616',
      },
      headerTitle: {
        color: light ? '#111827' : '#f4f4f5',
        fontWeight: '700',
      },
      headerSubtitle: {
        color: light ? '#6b7280' : '#71717a',
      },
      formButtonPrimary: {
        background: light ? '#059669' : '#34d399',
        color: '#0e0e0e',
        fontWeight: '600',
      },
      formFieldLabel: {
        color: light ? '#111827' : '#f4f4f5',
      },
      formFieldInput: {
        background: light ? '#f9fafb' : '#0e0e0e',
        border: light ? '1px solid #e5e7eb' : '1px solid #2a2a2a',
        color: light ? '#111827' : '#f4f4f5',
      },
      footerActionLink: {
        color: light ? '#059669' : '#34d399',
      },
      footerActionText: {
        color: light ? '#6b7280' : '#71717a',
      },
      identityPreviewText: {
        color: light ? '#111827' : '#f4f4f5',
      },
      identityPreviewEditButton: {
        color: light ? '#059669' : '#34d399',
      },
      dividerLine: {
        background: light ? '#e5e7eb' : '#2a2a2a',
      },
      dividerText: {
        color: light ? '#6b7280' : '#71717a',
      },
      socialButtonsBlockButton: {
        border: light ? '1px solid #e5e7eb' : '1px solid #2a2a2a',
        background: light ? '#f9fafb' : '#0e0e0e',
        color: light ? '#111827' : '#f4f4f5',
      },
      socialButtonsBlockButtonText: {
        color: light ? '#111827' : '#f4f4f5',
      },
      alternativeMethodsBlockButton: {
        border: light ? '1px solid #e5e7eb' : '1px solid #2a2a2a',
        background: light ? '#f9fafb' : '#0e0e0e',
        color: light ? '#111827' : '#f4f4f5',
      },
      otpCodeFieldInput: {
        border: light ? '1px solid #e5e7eb' : '1px solid #2a2a2a',
        color: light ? '#111827' : '#f4f4f5',
        background: light ? '#f9fafb' : '#0e0e0e',
      },
    }
  }
}

export default function SignInPage() {
  const [light, setLight] = useState(false)

  useEffect(() => {
    // Set initial theme
    setLight(document.documentElement.classList.contains('light'))

    // Watch for theme changes
    const observer = new MutationObserver(() => {
      setLight(document.documentElement.classList.contains('light'))
    })

    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    })

    return () => observer.disconnect()
  }, [])

  return (
    <div className="flex min-h-screen items-center justify-center"
      style={{ background: light ? '#f9fafb' : '#0e0e0e' }}>
      <SignIn routing="hash" appearance={getAppearance(light)} />
    </div>
  )
}