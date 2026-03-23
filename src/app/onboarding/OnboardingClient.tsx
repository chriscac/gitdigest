'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'

interface Repo {
  id: number
  full_name: string
  name: string
  owner: { login: string }
  private: boolean
  description: string | null
  updated_at: string
}

type Step = 'token' | 'repos'

export default function OnboardingClient() {
  const router = useRouter()
  const [step, setStep] = useState<Step>('token')
  const [token, setToken] = useState('')
  const [tokenError, setTokenError] = useState('')
  const [verifying, setVerifying] = useState(false)
  const [repos, setRepos] = useState<Repo[]>([])
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [search, setSearch] = useState('')

  const handleVerifyToken = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!token.trim()) return
    setVerifying(true)
    setTokenError('')

    // Save token first, then fetch repos
    const resp = await fetch('/api/github/connect', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: token.trim() }),
    })
    const data = await resp.json()

    if (data.error) {
      setTokenError(data.error)
      setVerifying(false)
      return
    }

    setRepos(data.repos || [])
    setStep('repos')
    setVerifying(false)
  }

  const toggle = (fullName: string) => {
    setSelected(prev => {
      const next = new Set(prev)
      if (next.has(fullName)) {
        next.delete(fullName)
      } else {
        if (next.size >= 3) return prev
        next.add(fullName)
      }
      return next
    })
  }

  const handleSave = async () => {
    if (selected.size === 0) {
      setSaveError('Select at least one repo')
      return
    }
    setSaving(true)
    setSaveError('')

    const repoObjects = repos
      .filter(r => selected.has(r.full_name))
      .map(r => ({
        full_name: r.full_name,
        name: r.name,
        owner: r.owner.login,
      }))

    const resp = await fetch('/api/repos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ repos: repoObjects }),
    })
    const data = await resp.json()

    if (data.ok) {
      router.push('/dashboard')
    } else {
      setSaveError(data.error || 'Failed to save')
      setSaving(false)
    }
  }

  const filtered = repos.filter(r =>
    r.full_name.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="min-h-screen bg-[#0d1117] text-white p-6">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-4">
            <span className="text-xl">⚡</span>
            <span className="font-bold text-lg">GitDigest</span>
          </div>
          {step === 'token' ? (
            <>
              <div className="text-[#58a6ff] text-sm font-semibold mb-2">Step 1 of 2</div>
              <h1 className="text-3xl font-bold mb-2">Connect GitHub</h1>
              <p className="text-[#8b949e]">
                Paste a GitHub Personal Access Token so GitDigest can read your activity.
                It only needs read access.
              </p>
            </>
          ) : (
            <>
              <div className="text-[#58a6ff] text-sm font-semibold mb-2">Step 2 of 2</div>
              <h1 className="text-3xl font-bold mb-2">Pick your repos</h1>
              <p className="text-[#8b949e]">
                Choose up to 3 repos to track for your daily standup digest.
              </p>
            </>
          )}
        </div>

        {/* Step 1: Token */}
        {step === 'token' && (
          <div>
            <div className="bg-[#161b22] border border-[#30363d] rounded-xl p-6 mb-6">
              <div className="text-sm text-[#8b949e] mb-4">
                <strong className="text-white">How to get a token:</strong>
                <ol className="mt-2 space-y-1 list-decimal list-inside text-[#8b949e]">
                  <li>Go to <a href="https://github.com/settings/tokens/new" target="_blank" rel="noopener noreferrer" className="text-[#58a6ff] hover:underline">GitHub → Settings → Tokens (classic) → New token</a></li>
                  <li>Set expiration: 90 days or more</li>
                  <li>Check: <code className="text-green-400 bg-[#0d1117] px-1 rounded">repo</code> (for private repos) or <code className="text-green-400 bg-[#0d1117] px-1 rounded">public_repo</code> (public only)</li>
                  <li>Generate and paste below</li>
                </ol>
              </div>

              <form onSubmit={handleVerifyToken} className="space-y-3">
                <input
                  type="password"
                  value={token}
                  onChange={e => setToken(e.target.value)}
                  placeholder="ghp_xxxxxxxxxxxxxxxxxxxx"
                  className="w-full bg-[#0d1117] border border-[#30363d] rounded-lg px-4 py-3 text-sm font-mono placeholder-[#484f58] focus:outline-none focus:border-[#58a6ff] transition-colors"
                />
                {tokenError && (
                  <div className="text-sm text-red-400 bg-red-900/20 border border-red-900/30 rounded-lg px-4 py-3">
                    {tokenError}
                  </div>
                )}
                <button
                  type="submit"
                  disabled={verifying || !token.trim()}
                  className="w-full bg-[#238636] hover:bg-[#2ea043] disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold py-3 rounded-xl transition-colors"
                >
                  {verifying ? 'Verifying...' : 'Connect GitHub →'}
                </button>
              </form>
            </div>

            <div className="text-center text-xs text-[#484f58]">
              🔒 Your token is stored encrypted and only used to fetch your GitHub activity.
              <br />
              We never push, write, or modify anything in your repos.
            </div>
          </div>
        )}

        {/* Step 2: Repos */}
        {step === 'repos' && (
          <div>
            {/* Search */}
            <div className="mb-4">
              <input
                type="text"
                placeholder="Search repos..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full bg-[#161b22] border border-[#30363d] rounded-lg px-4 py-2.5 text-sm placeholder-[#484f58] focus:outline-none focus:border-[#58a6ff] transition-colors"
              />
            </div>

            {/* Selection counter */}
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm text-[#8b949e]">{selected.size}/3 selected</span>
              {selected.size > 0 && (
                <button onClick={() => setSelected(new Set())} className="text-sm text-[#484f58] hover:text-[#8b949e]">
                  Clear
                </button>
              )}
            </div>

            {/* Repo list */}
            <div className="bg-[#161b22] border border-[#30363d] rounded-xl overflow-hidden mb-6">
              {filtered.length === 0 ? (
                <div className="py-12 text-center text-[#484f58]">No repos found</div>
              ) : (
                <div className="divide-y divide-[#21262d] max-h-96 overflow-y-auto">
                  {filtered.map(repo => {
                    const isSelected = selected.has(repo.full_name)
                    const isDisabled = !isSelected && selected.size >= 3
                    return (
                      <button
                        key={repo.id}
                        onClick={() => !isDisabled && toggle(repo.full_name)}
                        disabled={isDisabled}
                        className={`w-full flex items-center gap-4 px-4 py-3.5 text-left transition-colors ${
                          isSelected ? 'bg-[#1c2128]' : isDisabled ? 'opacity-40 cursor-not-allowed' : 'hover:bg-[#1c2128]'
                        }`}
                      >
                        <div className={`w-4 h-4 rounded border flex-shrink-0 flex items-center justify-center transition-colors ${
                          isSelected ? 'bg-[#58a6ff] border-[#58a6ff]' : 'border-[#30363d]'
                        }`}>
                          {isSelected && (
                            <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
                              <path d="M1 4L3.5 6.5L9 1" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                            </svg>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-sm text-[#e6edf3] truncate">{repo.full_name}</span>
                            {repo.private && (
                              <span className="text-xs text-[#484f58] border border-[#30363d] px-1.5 py-0.5 rounded">private</span>
                            )}
                          </div>
                          {repo.description && (
                            <div className="text-xs text-[#484f58] mt-0.5 truncate">{repo.description}</div>
                          )}
                        </div>
                        <div className="text-xs text-[#484f58] flex-shrink-0">
                          {new Date(repo.updated_at).toLocaleDateString()}
                        </div>
                      </button>
                    )
                  })}
                </div>
              )}
            </div>

            {saveError && (
              <div className="mb-4 text-sm text-red-400 bg-red-900/20 border border-red-900/30 rounded-lg px-4 py-3">
                {saveError}
              </div>
            )}

            <button
              onClick={handleSave}
              disabled={selected.size === 0 || saving}
              className="w-full bg-[#238636] hover:bg-[#2ea043] disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold py-3 rounded-xl transition-colors"
            >
              {saving ? 'Setting up...' : `Track ${selected.size} repo${selected.size !== 1 ? 's' : ''} →`}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
