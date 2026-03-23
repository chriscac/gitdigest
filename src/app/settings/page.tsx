import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import SettingsClient from './SettingsClient'

export default async function SettingsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/')

  const { data: profile } = await supabase
    .from('profiles')
    .select('github_username, plan, trial_ends_at, digest_email, digest_time')
    .eq('id', user.id)
    .single()

  const { data: repos } = await supabase
    .from('tracked_repos')
    .select('repo_full_name, repo_name')
    .eq('user_id', user.id)
    .eq('active', true)

  return (
    <SettingsClient
      email={user.email || ''}
      digestEmail={profile?.digest_email || user.email || ''}
      githubUsername={profile?.github_username || ''}
      plan={profile?.plan || 'trial'}
      trialEndsAt={profile?.trial_ends_at || null}
      trackedRepos={repos?.map(r => r.repo_full_name) || []}
    />
  )
}
