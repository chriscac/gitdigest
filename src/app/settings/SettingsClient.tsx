'use client'

import { useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

interface Props {
  email: string
  digestEmail: string
  githubUsername: string
  plan: string
  trialEndsAt: string | null
  trackedRepos: string[]
}

export default function SettingsClient({ email, digestEmail: initialDigestEmail, githubUsername, plan, trialEndsAt, trackedRepos }: Props) {
  const router = useRouter()
  const [digestEmail, setDigestEmail] = useState(initialDigestEmail)
  const [saving, setSaving] = useState(false)
  const [savedMsg, setSavedMsg] = useState('')

  const handleSaveEmail = async () => {
    setSaving(true)
    setSavedMsg('')
    
    const supabase = createClient()
    const { error } = await supabase
      .from('profiles')
      .update({ digest_email: digestEmail })
      .eq('id', (await supabase.auth.getUser()).data.user?.id)

    if (!error) {
      setSavedMsg('Saved!')
      setTimeout(() => setSavedMsg(''), 3000)
    }
    setSaving(false)
  }

  const handleSignOut = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/')
  }

  const trialDaysLeft = trialEndsAt
    ? Math.max(0, Math.ceil((new Date(trialEndsAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
    : 0

  return (
    <div className="min-h-screen bg-[#0d1117] text-white">
      {/* Nav */}
      <nav className="border-b border-[#21262d] px-6 py-4">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <Link href="/dashboard" className="flex items-center gap-2">
            <span className="text-xl">⚡</span>
            <span className="font-bold text-lg tracking-tight">GitDigest</span>
          </Link>
          <button
            onClick={handleSignOut}
            className="text-sm text-[#484f58] hover:text-[#8b949e] transition-colors"
          >
            Sign out
          </button>
        </div>
      </nav>

      <div className="max-w-2xl mx-auto px-6 py-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold">Settings</h1>
        </div>

        {/* Account */}
        <div className="bg-[#161b22] border border-[#30363d] rounded-xl p-6 mb-6">
          <h2 className="font-semibold mb-4">Account</h2>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between items-center">
              <span className="text-[#8b949e]">GitHub</span>
              <span>@{githubUsername || 'unknown'}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-[#8b949e]">Login email</span>
              <span className="text-[#484f58]">{email}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-[#8b949e]">Plan</span>
              <div className="flex items-center gap-2">
                <span className="capitalize">{plan}</span>
                {plan === 'trial' && (
                  <span className="text-xs text-[#8b949e]">({trialDaysLeft} days left)</span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Digest email */}
        <div className="bg-[#161b22] border border-[#30363d] rounded-xl p-6 mb-6">
          <h2 className="font-semibold mb-1">Digest delivery</h2>
          <p className="text-sm text-[#8b949e] mb-4">
            Where to send your daily standup digest. By default, sent at 8am.
          </p>
          <div className="flex gap-3">
            <input
              type="email"
              value={digestEmail}
              onChange={e => setDigestEmail(e.target.value)}
              className="flex-1 bg-[#0d1117] border border-[#30363d] rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-[#58a6ff] transition-colors"
            />
            <button
              onClick={handleSaveEmail}
              disabled={saving}
              className="bg-[#21262d] hover:bg-[#30363d] border border-[#30363d] px-4 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-50"
            >
              {saving ? 'Saving...' : savedMsg || 'Save'}
            </button>
          </div>
        </div>

        {/* Tracked repos */}
        <div className="bg-[#161b22] border border-[#30363d] rounded-xl p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-semibold">Tracked repos</h2>
              <p className="text-sm text-[#8b949e] mt-0.5">{trackedRepos.length}/3 repos</p>
            </div>
            <Link
              href="/onboarding"
              className="text-sm text-[#58a6ff] hover:underline"
            >
              Change repos
            </Link>
          </div>
          {trackedRepos.length === 0 ? (
            <p className="text-sm text-[#484f58]">No repos tracked yet.</p>
          ) : (
            <div className="space-y-2">
              {trackedRepos.map(repo => (
                <div key={repo} className="flex items-center gap-2 text-sm">
                  <span className="text-green-400">●</span>
                  <span className="text-[#e6edf3]">{repo}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Subscription */}
        {(plan === 'trial' || plan === 'expired') && (
          <div className="bg-[#1c2128] border border-[#58a6ff]/30 rounded-xl p-6">
            <h2 className="font-semibold mb-1">
              {plan === 'expired' ? 'Trial expired' : `${trialDaysLeft} days left in trial`}
            </h2>
            <p className="text-sm text-[#8b949e] mb-4">
              Upgrade to keep your daily standup digests coming. Stripe coming soon — email chriscac@gmail.com to pay now.
            </p>
            <div className="flex gap-3">
              <div className="flex-1 border border-[#30363d] rounded-lg p-4 text-center">
                <div className="font-bold text-lg">$9/mo</div>
                <div className="text-xs text-[#8b949e] mt-1">Starter · 3 repos</div>
              </div>
              <div className="flex-1 border border-[#58a6ff]/50 rounded-lg p-4 text-center">
                <div className="font-bold text-lg">$19/mo</div>
                <div className="text-xs text-[#8b949e] mt-1">Pro · Unlimited repos</div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
