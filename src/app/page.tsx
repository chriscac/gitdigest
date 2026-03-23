import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import LoginButton from '@/components/LoginButton'

export default async function LandingPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (user) {
    redirect('/dashboard')
  }

  return (
    <div className="min-h-screen bg-[#0d1117] text-white">
      {/* Nav */}
      <nav className="border-b border-[#21262d] px-6 py-4">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xl">⚡</span>
            <span className="font-bold text-lg tracking-tight">GitDigest</span>
          </div>
          <LoginButton />
        </div>
      </nav>

      {/* Hero */}
      <main className="max-w-4xl mx-auto px-6 pt-24 pb-16 text-center">
        <div className="inline-flex items-center gap-2 bg-[#161b22] border border-[#30363d] rounded-full px-4 py-1.5 text-sm text-[#8b949e] mb-8">
          <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
          Free 14-day trial — no credit card
        </div>

        <h1 className="text-5xl sm:text-6xl font-bold tracking-tight mb-6 leading-tight">
          Wake up standup-ready.
          <br />
          <span className="text-[#58a6ff]">Every morning.</span>
        </h1>

        <p className="text-xl text-[#8b949e] max-w-2xl mx-auto mb-10 leading-relaxed">
          GitDigest reads your commits, PRs, and reviews overnight and emails you 
          3 clean standup bullets before your alarm goes off.
        </p>

        <LoginButton size="lg" />

        <p className="mt-4 text-sm text-[#484f58]">
          GitHub OAuth · Takes 30 seconds
        </p>
      </main>

      {/* Demo digest */}
      <div className="max-w-lg mx-auto px-6 mb-20">
        <div className="bg-[#161b22] border border-[#30363d] rounded-xl p-6">
          <div className="text-xs text-[#8b949e] font-semibold uppercase tracking-wider mb-4">
            Your standup for yesterday ⚡
          </div>
          <ul className="space-y-3">
            {[
              'Shipped the auth middleware refactor — token refresh now handles edge cases',
              'Merged the dashboard pagination PR after 3 rounds of review',
              'Reviewed 2 PRs for the API team and left detailed feedback',
            ].map((bullet, i) => (
              <li key={i} className="flex items-start gap-3">
                <span className="text-green-400 mt-0.5">✓</span>
                <span className="text-[#e6edf3] text-sm leading-relaxed">{bullet}</span>
              </li>
            ))}
          </ul>
          <div className="mt-5 pt-4 border-t border-[#21262d] flex gap-4 text-xs text-[#484f58]">
            <span>8 commits</span>
            <span>·</span>
            <span>1 PR merged</span>
            <span>·</span>
            <span>2 reviews</span>
          </div>
        </div>
        <p className="text-center text-xs text-[#484f58] mt-3">
          This is what your inbox looks like at 8am
        </p>
      </div>

      {/* Features */}
      <div className="max-w-5xl mx-auto px-6 mb-24">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          {[
            {
              icon: '🔗',
              title: 'Connect GitHub',
              desc: 'OAuth in one click. Reads your commits, PRs, and code reviews.',
            },
            {
              icon: '🤖',
              title: 'AI summarizes overnight',
              desc: "Claude reads your raw git history and turns it into 3 human-sounding bullets.",
            },
            {
              icon: '📬',
              title: 'Email by 8am',
              desc: 'Wake up with your standup already written. Copy-paste and you\'re done.',
            },
          ].map((f) => (
            <div key={f.title} className="bg-[#161b22] border border-[#30363d] rounded-xl p-6">
              <div className="text-2xl mb-3">{f.icon}</div>
              <div className="font-semibold text-[#e6edf3] mb-2">{f.title}</div>
              <div className="text-sm text-[#8b949e] leading-relaxed">{f.desc}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Pricing */}
      <div className="max-w-3xl mx-auto px-6 mb-24">
        <h2 className="text-2xl font-bold text-center mb-10">Simple pricing</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {[
            {
              name: 'Starter',
              price: '$9',
              period: '/month',
              features: ['Up to 3 repos', 'Daily email digest', '14-day history', 'GitHub OAuth'],
              cta: 'Start free trial',
              highlight: false,
            },
            {
              name: 'Pro',
              price: '$19',
              period: '/month',
              features: ['Unlimited repos', 'Daily + weekly digest', '90-day history', 'Slack delivery (soon)'],
              cta: 'Start free trial',
              highlight: true,
            },
          ].map((plan) => (
            <div
              key={plan.name}
              className={`border rounded-xl p-6 ${plan.highlight
                ? 'border-[#58a6ff] bg-[#161b22]'
                : 'border-[#30363d] bg-[#161b22]'
              }`}
            >
              {plan.highlight && (
                <div className="text-xs text-[#58a6ff] font-semibold uppercase tracking-wider mb-3">Most popular</div>
              )}
              <div className="font-bold text-xl mb-1">{plan.name}</div>
              <div className="flex items-baseline gap-1 mb-5">
                <span className="text-3xl font-bold">{plan.price}</span>
                <span className="text-[#8b949e]">{plan.period}</span>
              </div>
              <ul className="space-y-2 mb-6">
                {plan.features.map(f => (
                  <li key={f} className="flex items-center gap-2 text-sm text-[#8b949e]">
                    <span className="text-green-400">✓</span>
                    {f}
                  </li>
                ))}
              </ul>
              <LoginButton label={plan.cta} />
            </div>
          ))}
        </div>
        <p className="text-center text-sm text-[#484f58] mt-6">
          14-day free trial on both plans. No credit card required.
        </p>
      </div>

      {/* Footer */}
      <footer className="border-t border-[#21262d] py-8 text-center text-sm text-[#484f58]">
        <span className="mr-1">⚡</span> GitDigest · Built overnight by a developer, for developers
      </footer>
    </div>
  )
}
