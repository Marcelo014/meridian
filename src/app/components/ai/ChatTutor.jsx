'use client'

import { useState } from 'react'
import { useAI } from '@/lib/aiContext'

export default function ChatTutor({ ticker, quote, stats, news, rsi, macd }) {
  const { capabilities } = useAI()
  const [open, setOpen] = useState(false)
  const [input, setInput] = useState('')
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: 'Hi! I\'m your Meridian tutor. Ask me anything about what you\'re looking at.',
    }
  ])
  const [loading, setLoading] = useState(false)

  if (!capabilities.chat) return null

  async function handleSend(e) {
    e.preventDefault()
    if (!input.trim() || loading) return

    const userMessage = { role: 'user', text: input }
    setMessages(prev => [...prev, userMessage])
    setInput('')
    setLoading(true)

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [...messages, userMessage].map(m => ({
            role: m.role === 'assistant' ? 'assistant' : 'user',
            content: m.text,
          })),
          ticker,
          company: quote?.company,
          price: quote?.price,
          open: quote?.open,
          high: quote?.high,
          low: quote?.low,
          volume: quote?.volume,
          week_52_high: stats?.week_52_high,
          week_52_low: stats?.week_52_low,
          market_cap: stats?.market_cap,
          news,
          rsi,
          macd,
        })
      })

      if (res.status === 401) {
        setMessages(prev => [...prev, { role: 'assistant', text: 'Please sign in to use the chat tutor.' }])
        return
      }
      if (!res.ok) throw new Error(`Chat fetch failed: ${res.status}`)

      const data = await res.json()
      if (data.error) throw new Error(data.error)
      setMessages(prev => [...prev, { role: 'assistant', text: data.reply }])
    } catch (err) {
      setMessages(prev => [...prev, { role: 'assistant', text: 'Sorry, something went wrong. Try again.' }])
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed right-0 top-14 bottom-0 z-40 flex"
      style={{ pointerEvents: 'none' }}>

      {/* Panel */}
      <div
        className="flex flex-col h-full transition-all duration-300"
        style={{
          width: open ? '300px' : '0px',
          overflow: 'hidden',
          background: 'var(--surface)',
          borderLeft: '1px solid var(--border)',
          pointerEvents: 'all',
        }}>

        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 flex-shrink-0"
          style={{ borderBottom: '1px solid var(--border)' }}>
          <p className="text-sm font-semibold">Chat Tutor</p>
          <span className="text-xs px-2 py-0.5 rounded-full"
            style={{ background: 'var(--background)', color: 'var(--accent)', border: '1px solid var(--border)' }}>
            AI On
          </span>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3">
          {messages.map((msg, i) => (
            <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className="rounded-xl px-3 py-2 text-sm max-w-xs"
                style={{
                  background: msg.role === 'user' ? 'var(--accent)' : 'var(--background)',
                  color: msg.role === 'user' ? '#0e0e0e' : 'var(--text-primary)',
                }}>
                {msg.text}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex justify-start">
              <div className="rounded-xl px-3 py-2 text-sm"
                style={{ background: 'var(--background)', color: 'var(--text-muted)' }}>
                Thinking...
              </div>
            </div>
          )}
        </div>

        {/* Input */}
        <form onSubmit={handleSend} className="p-3 flex gap-2 flex-shrink-0"
          style={{ borderTop: '1px solid var(--border)' }}>
          <input
            type="text"
            value={input}
            onChange={e => setInput(e.target.value)}
            placeholder="Ask anything..."
            className="flex-1 px-3 py-1.5 rounded-lg text-sm"
            style={{
              background: 'var(--background)',
              border: '1px solid var(--border)',
              color: 'var(--text-primary)',
              outline: 'none',
            }}
          />
          <button type="submit" disabled={loading}
            className="px-3 py-1.5 rounded-lg text-sm font-semibold"
            style={{ background: 'var(--accent)', color: '#0e0e0e', opacity: loading ? 0.6 : 1 }}>
            Send
          </button>
        </form>
      </div>

      {/* Toggle tab */}
      <button
        onClick={() => setOpen(!open)}
        className="self-center flex-shrink-0 px-1 py-4 text-xs font-semibold rounded-l-lg"
        style={{
          background: 'var(--surface)',
          border: '1px solid var(--border)',
          borderRight: 'none',
          color: 'var(--accent)',
          pointerEvents: 'all',
          writingMode: 'vertical-rl',
          letterSpacing: '0.1em',
        }}>
        {open ? 'Close' : 'Tutor'}
      </button>
    </div>
  )
}