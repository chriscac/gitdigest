import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { fetchUserRepos } from '@/lib/github'

export async function GET() {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('github_access_token')
      .eq('id', user.id)
      .single()

    if (!profile?.github_access_token) {
      return NextResponse.json({ error: 'No GitHub token. Please complete onboarding.' }, { status: 400 })
    }

    const repos = await fetchUserRepos(profile.github_access_token)
    repos.sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime())

    return NextResponse.json({ repos: repos.slice(0, 100) })
  } catch (err) {
    console.error('Error fetching repos:', err)
    return NextResponse.json({ error: 'Failed to fetch repos' }, { status: 500 })
  }
}
