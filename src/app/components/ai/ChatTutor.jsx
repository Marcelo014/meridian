'use client'

import { useState } from 'react'

export default function ChatTutor() {
  const [open, setOpen] = useState(false)
  const [input, setInput] = useState('')
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: 'Hi! I\'m your Meridian tutor. Ask me anything about what you\'re looking at.',
    }
  ])

  function handleSend(e) {
    e.preventDefault()
    if (!input.trim()) return
    setMessages(prev => [...prev, { role: 'user', text: input }])
    setInput('')
    setTimeout(() => {
      setMessages(prev => [...prev, {
        role: 'assistant',
        text: 'AI is currently off. Enable it from the AI settings page to get real responses.',
      }])
    }, 500)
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
            style={{ background: 'var(--background)', color: 'var(--text-muted)', border: '1px solid var(--border)' }}>
            AI Off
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
          <button type="submit" className="px-3 py-1.5 rounded-lg text-sm font-semibold"
            style={{ background: 'var(--accent)', color: '#0e0e0e' }}>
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