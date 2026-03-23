import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/server'
import { fetchDayActivity } from '@/lib/github'
import { generateDigest } from '@/lib/claude'

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json().catch(() => ({})) as { date?: string }
    
    // Default to yesterday
    const targetDate = body.date 
      ? new Date(body.date)
      : (() => {
          const d = new Date()
          d.setDate(d.getDate() - 1)
          return d
        })()

    const dateStr = targetDate.toISOString().split('T')[0]

    // Get profile with GitHub token
    const { data: profile } = await supabase
      .from('profiles')
      .select('github_access_token, github_username')
      .eq('id', user.id)
      .single()

    if (!profile?.github_access_token) {
      return NextResponse.json({ error: 'No GitHub token. Please reconnect.' }, { status: 400 })
    }

    // Get tracked repos
    const { data: repos } = await supabase
      .from('tracked_repos')
      .select('repo_full_name')
      .eq('user_id', user.id)
      .eq('active', true)

    if (!repos || repos.length === 0) {
      return NextResponse.json({ error: 'No repos tracked. Set up repos first.' }, { status: 400 })
    }

    const repoNames = repos.map(r => r.repo_full_name)

    // Fetch activity
    const activity = await fetchDayActivity(
      profile.github_access_token,
      profile.github_username || '',
      repoNames,
      targetDate
    )

    // Generate digest
    const bullets = await generateDigest({
      ...activity,
      date: dateStr,
      username: profile.github_username || '',
    })

    // Save to DB
    const serviceSupabase = await createServiceClient()
    const { data: digest, error: saveError } = await serviceSupabase
      .from('digests')
      .upsert({
        user_id: user.id,
        date: dateStr,
        bullets,
        raw_activity: activity,
        commit_count: activity.commits.length,
        pr_count: activity.prs.length,
        review_count: activity.reviews.length,
      }, { onConflict: 'user_id,date' })
      .select()
      .single()

    if (saveError) throw saveError

    return NextResponse.json({
      ok: true,
      digest: {
        id: digest.id,
        date: dateStr,
        bullets,
        commitCount: activity.commits.length,
        prCount: activity.prs.length,
        reviewCount: activity.reviews.length,
      },
    })
  } catch (err) {
    console.error('Error generating digest:', err)
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to generate digest' },
      { status: 500 }
    )
  }
}
