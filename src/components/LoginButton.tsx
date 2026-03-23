'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'

interface LoginButtonProps {
  size?: 'sm' | 'md' | 'lg'
  label?: string
}

export default function LoginButton({ size = 'md', label }: LoginButtonProps) {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [loading, setLoading] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [error, setError] = useState('')

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email) return
    setLoading(true)
    setError('')

    const supabase = createClient()
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: `${window.location.origin}/api/auth/callback?next=/onboarding`,
      },
    })

    if (error) {
      setError(error.message)
      setLoading(false)
    } else {
      setSent(true)
      setLoading(false)
    }
  }

  const sizeClasses = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2 text-sm',
    lg: 'px-6 py-3 text-base',
  }

  if (sent) {
    return (
      <div className="text-center">
        <div className="text-green-400 text-sm font-medium">✓ Magic link sent!</div>
        <div className="text-[#8b949e] text-xs mt-1">Check your inbox and click the link.</div>
      </div>
    )
  }

  if (showForm) {
    return (
      <form onSubmit={handleLogin} className="flex gap-2 flex-wrap justify-center">
        <input
          type="email"
          value={email}
          onChange={e => setEmail(e.target.value)}
          placeholder="you@example.com"
          required
          className="bg-[#161b22] border border-[#30363d] rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-[#58a6ff] transition-colors text-white placeholder-[#484f58] w-64"
        />
        <button
          type="submit"
          disabled={loading}
          className={`${sizeClasses[size]} bg-white text-gray-900 font-semibold rounded-lg hover:bg-gray-100 transition-colors disabled:opacity-50`}
        >
          {loading ? 'Sending...' : 'Send magic link'}
        </button>
        {error && <div className="w-full text-xs text-red-400 text-center">{error}</div>}
      </form>
    )
  }

  return (
    <button
      onClick={() => setShowForm(true)}
      className={`${sizeClasses[size]} flex items-center gap-2 bg-white text-gray-900 font-semibold rounded-lg hover:bg-gray-100 transition-colors`}
    >
      <span>✉️</span>
      {label || 'Get started free'}
    </button>
  )
}
