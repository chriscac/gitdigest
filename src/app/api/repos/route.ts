import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET() {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { data: repos } = await supabase
      .from('tracked_repos')
      .select('*')
      .eq('user_id', user.id)
      .eq('active', true)
      .order('created_at', { ascending: false })

    return NextResponse.json({ repos: repos || [] })
  } catch (err) {
    console.error('Error:', err)
    return NextResponse.json({ error: 'Failed to fetch tracked repos' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { repos } = await request.json() as { repos: { full_name: string; name: string; owner: string }[] }
    
    if (!Array.isArray(repos)) {
      return NextResponse.json({ error: 'repos must be an array' }, { status: 400 })
    }

    // Check plan limits (trial/starter = max 3)
    const { data: profile } = await supabase
      .from('profiles')
      .select('plan')
      .eq('id', user.id)
      .single()

    const maxRepos = profile?.plan === 'pro' ? 999 : 3
    if (repos.length > maxRepos) {
      return NextResponse.json(
        { error: `Your plan allows up to ${maxRepos} repos` },
        { status: 400 }
      )
    }

    // Deactivate all current tracked repos
    await supabase
      .from('tracked_repos')
      .update({ active: false })
      .eq('user_id', user.id)

    // Upsert new selection
    if (repos.length > 0) {
      const toInsert = repos.map(r => ({
        user_id: user.id,
        repo_full_name: r.full_name,
        repo_name: r.name,
        repo_owner: r.owner,
        active: true,
      }))

      const { error } = await supabase
        .from('tracked_repos')
        .upsert(toInsert, { onConflict: 'user_id,repo_full_name' })

      if (error) throw error
    }

    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('Error saving repos:', err)
    return NextResponse.json({ error: 'Failed to save repos' }, { status: 500 })
  }
}
