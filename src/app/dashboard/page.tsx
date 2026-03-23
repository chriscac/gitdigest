import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import DashboardClient from './DashboardClient'

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/')

  // Get profile info
  const { data: profile } = await supabase
    .from('profiles')
    .select('github_username, plan, trial_ends_at, digest_email')
    .eq('id', user.id)
    .single()

  // Check onboarding
  const { data: repos } = await supabase
    .from('tracked_repos')
    .select('repo_full_name')
    .eq('user_id', user.id)
    .eq('active', true)

  if (!repos || repos.length === 0) {
    redirect('/onboarding')
  }

  return (
    <DashboardClient
      username={profile?.github_username || user.email || ''}
      plan={profile?.plan || 'trial'}
      trialEndsAt={profile?.trial_ends_at || null}
      digestEmail={profile?.digest_email || user.email || ''}
      trackedRepos={repos.map(r => r.repo_full_name)}
    />
  )
}
