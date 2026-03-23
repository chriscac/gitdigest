import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/server'
import { fetchUserRepos } from '@/lib/github'

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { token } = await request.json() as { token: string }
    
    if (!token || !token.startsWith('gh')) {
      return NextResponse.json({ error: 'Invalid token format. Should start with "gh".' }, { status: 400 })
    }

    // Verify token by fetching user info
    const userResp = await fetch('https://api.github.com/user', {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github.v3+json',
      },
    })

    if (!userResp.ok) {
      return NextResponse.json(
        { error: 'Invalid GitHub token. Please check and try again.' },
        { status: 400 }
      )
    }

    const githubUser = await userResp.json()
    const username = githubUser.login

    // Save token to profile using service client (bypasses RLS)
    const serviceSupabase = await createServiceClient()
    const { error: updateError } = await serviceSupabase
      .from('profiles')
      .update({
        github_access_token: token,
        github_username: username,
      })
      .eq('id', user.id)

    if (updateError) {
      throw updateError
    }

    // Fetch their repos
    const repos = await fetchUserRepos(token)
    repos.sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime())

    return NextResponse.json({
      ok: true,
      username,
      repos: repos.slice(0, 100),
    })
  } catch (err) {
    console.error('Error connecting GitHub:', err)
    return NextResponse.json(
      { error: 'Failed to connect GitHub. Please try again.' },
      { status: 500 }
    )
  }
}
