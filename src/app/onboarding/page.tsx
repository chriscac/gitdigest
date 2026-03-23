import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import OnboardingClient from './OnboardingClient'

export default async function OnboardingPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/')

  // If already have repos AND github token, go to dashboard
  const { data: profile } = await supabase
    .from('profiles')
    .select('github_access_token')
    .eq('id', user.id)
    .single()

  const { data: repos } = await supabase
    .from('tracked_repos')
    .select('id')
    .eq('user_id', user.id)
    .eq('active', true)
    .limit(1)

  if (profile?.github_access_token && repos && repos.length > 0) {
    redirect('/dashboard')
  }

  return <OnboardingClient />
}
