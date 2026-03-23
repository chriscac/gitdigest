'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

interface Digest {
  id: string
  date: string
  bullets: string[]
  commit_count: number
  pr_count: number
  review_count: number
  email_sent_at: string | null
}

interface Props {
  username: string
  plan: string
  trialEndsAt: string | null
  digestEmail: string
  trackedRepos: string[]
}

export default function DashboardClient({ username, plan, trialEndsAt, digestEmail, trackedRepos }: Props) {
  const router = useRouter()
  const [digests, setDigests] = useState<Digest[]>([])
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [generateMsg, setGenerateMsg] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    fetchDigests()
  }, [])

  const fetchDigests = async () => {
    setLoading(true)
    const resp = await fetch('/api/digest/history')
    const data = await resp.json()
    if (data.digests) setDigests(data.digests)
    setLoading(false)
  }

  const handleGenerate = async () => {
    setGenerating(true)
    setGenerateMsg('')
    setError('')

    const resp = await fetch('/api/digest/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    })
    const data = await resp.json()

    if (data.ok) {
      setGenerateMsg(`✓ Generated digest for ${data.digest.date}`)
      fetchDigests()
    } else {
      setError(data.error || 'Failed to generate')
    }
    setGenerating(false)
  }

  const handleSignOut = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/')
  }

  const trialDaysLeft = trialEndsAt
    ? Math.max(0, Math.ceil((new Date(trialEndsAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
    : 0

  const isTrialActive = trialEndsAt && new Date(trialEndsAt) > new Date()

  return (
    <div className="min-h-screen bg-[#0d1117] text-white">
      {/* Nav */}
      <nav className="border-b border-[#21262d] px-6 py-4">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <Link href="/dashboard" className="flex items-center gap-2">
            <span className="text-xl">⚡</span>
            <span className="font-bold text-lg tracking-tight">GitDigest</span>
          </Link>
          <div className="flex items-center gap-4">
            <Link href="/settings" className="text-sm text-[#8b949e] hover:text-white transition-colors">
              Settings
            </Link>
            <button
              onClick={handleSignOut}
              className="text-sm text-[#484f58] hover:text-[#8b949e] transition-colors"
            >
              Sign out
            </button>
          </div>
        </div>
      </nav>

      <div className="max-w-5xl mx-auto px-6 py-8">
        {/* Header */}
        <div className="flex items-start justify-between mb-8 flex-wrap gap-4">
          <div>
            <h1 className="text-2xl font-bold">
              Good morning{username ? `, @${username}` : ''} 👋
            </h1>
            <p className="text-[#8b949e] mt-1">
              Your standup history · {trackedRepos.length} repo{trackedRepos.length !== 1 ? 's' : ''} tracked
            </p>
          </div>
          <div className="flex items-center gap-3">
            {isTrialActive && (
              <div className="text-xs text-[#8b949e] bg-[#161b22] border border-[#30363d] px-3 py-1.5 rounded-full">
                {trialDaysLeft} days left in trial
              </div>
            )}
            <button
              onClick={handleGenerate}
              disabled={generating}
              className="flex items-center gap-2 bg-[#21262d] hover:bg-[#30363d] disabled:opacity-50 text-sm font-medium px-4 py-2 rounded-lg transition-colors border border-[#30363d]"
            >
              {generating ? (
                <>
                  <span className="animate-spin">⚙️</span>
                  Generating...
                </>
              ) : (
                <>
                  <span>⚡</span>
                  Generate yesterday's digest
                </>
              )}
            </button>
          </div>
        </div>

        {/* Status messages */}
        {generateMsg && (
          <div className="mb-6 text-sm text-green-400 bg-green-900/20 border border-green-900/30 rounded-lg px-4 py-3">
            {generateMsg}
          </div>
        )}
        {error && (
          <div className="mb-6 text-sm text-red-400 bg-red-900/20 border border-red-900/30 rounded-lg px-4 py-3">
            {error}
          </div>
        )}

        {/* Digest list */}
        {loading ? (
          <div className="text-center py-16 text-[#484f58]">
            <div className="animate-spin text-2xl mb-2">⚙️</div>
            Loading digests...
          </div>
        ) : digests.length === 0 ? (
          <div className="bg-[#161b22] border border-[#30363d] rounded-xl p-12 text-center">
            <div className="text-4xl mb-4">📭</div>
            <h3 className="text-lg font-semibold mb-2">No digests yet</h3>
            <p className="text-[#8b949e] text-sm mb-6">
              Generate your first digest to see yesterday's GitHub activity.
            </p>
            <button
              onClick={handleGenerate}
              disabled={generating}
              className="bg-[#238636] hover:bg-[#2ea043] disabled:opacity-50 text-white font-semibold px-6 py-2.5 rounded-lg transition-colors"
            >
              {generating ? 'Generating...' : 'Generate now'}
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {digests.map((digest, i) => (
              <DigestCard key={digest.id} digest={digest} isLatest={i === 0} />
            ))}
          </div>
        )}

        {/* Tracked repos */}
        <div className="mt-8 bg-[#161b22] border border-[#30363d] rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-[#8b949e] uppercase tracking-wider">Tracked repos</h3>
            <Link href="/settings" className="text-xs text-[#58a6ff] hover:underline">Edit</Link>
          </div>
          <div className="flex flex-wrap gap-2">
            {trackedRepos.map(repo => (
              <span key={repo} className="text-xs bg-[#21262d] border border-[#30363d] px-2.5 py-1 rounded-full text-[#8b949e]">
                {repo}
              </span>
            ))}
          </div>
          <div className="mt-3 text-xs text-[#484f58]">
            Digests sent to: {digestEmail}
          </div>
        </div>
      </div>
    </div>
  )
}

function DigestCard({ digest, isLatest }: { digest: Digest; isLatest: boolean }) {
  const [expanded, setExpanded] = useState(isLatest)

  const stats = []
  if (digest.commit_count > 0) stats.push(`${digest.commit_count} commit${digest.commit_count !== 1 ? 's' : ''}`)
  if (digest.pr_count > 0) stats.push(`${digest.pr_count} PR${digest.pr_count !== 1 ? 's' : ''}`)
  if (digest.review_count > 0) stats.push(`${digest.review_count} review${digest.review_count !== 1 ? 's' : ''}`)

  const dateFormatted = new Date(digest.date + 'T12:00:00').toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  })

  return (
    <div className={`bg-[#161b22] border rounded-xl overflow-hidden ${isLatest ? 'border-[#58a6ff]/30' : 'border-[#30363d]'}`}>
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between px-5 py-4 hover:bg-[#1c2128] transition-colors text-left"
      >
        <div className="flex items-center gap-3">
          {isLatest && (
            <span className="text-xs bg-[#58a6ff]/20 text-[#58a6ff] border border-[#58a6ff]/20 px-2 py-0.5 rounded-full font-medium">
              Latest
            </span>
          )}
          <span className="font-medium text-sm">{dateFormatted}</span>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-xs text-[#484f58] hidden sm:block">
            {stats.join(' · ') || 'No activity'}
          </span>
          {digest.email_sent_at && (
            <span className="text-xs text-green-500">✉️ sent</span>
          )}
          <span className="text-[#484f58] text-xs">{expanded ? '▲' : '▼'}</span>
        </div>
      </button>

      {expanded && (
        <div className="px-5 pb-5 border-t border-[#21262d]">
          <div className="pt-4">
            {digest.bullets && digest.bullets.length > 0 ? (
              <ul className="space-y-3">
                {(Array.isArray(digest.bullets) ? digest.bullets : []).map((bullet: string, i: number) => (
                  <li key={i} className="flex items-start gap-3">
                    <span className="text-green-400 mt-0.5 flex-shrink-0">✓</span>
                    <span className="text-[#e6edf3] text-sm leading-relaxed">{bullet}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[#484f58] text-sm">No activity found for this day.</p>
            )}

            <div className="mt-4 pt-4 border-t border-[#21262d] text-xs text-[#484f58]">
              {stats.join(' · ') || 'No recorded activity'}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
