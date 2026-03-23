import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { fetchDayActivity } from '@/lib/github'
import { generateDigest } from '@/lib/claude'

function createAdminClient() {
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      cookies: {
        getAll: () => [],
        setAll: () => {},
      },
    }
  )
}

export async function POST(request: NextRequest) {
  // Verify cron secret
  const authHeader = request.headers.get('authorization')
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const supabase = createAdminClient()

  // Yesterday
  const yesterday = new Date()
  yesterday.setDate(yesterday.getDate() - 1)
  const dateStr = yesterday.toISOString().split('T')[0]

  // Get all active users with GitHub tokens
  const { data: profiles, error } = await supabase
    .from('profiles')
    .select('id, email, digest_email, github_username, github_access_token, plan, trial_ends_at')
    .not('github_access_token', 'is', null)
    .not('github_username', 'is', null)

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  const results = {
    processed: 0,
    skipped: 0,
    errors: 0,
  }

  for (const profile of profiles || []) {
    try {
      // Check if trial/subscription is active
      const isTrialActive = profile.trial_ends_at && new Date(profile.trial_ends_at) > new Date()
      const isSubscribed = profile.plan === 'starter' || profile.plan === 'pro'
      
      if (!isTrialActive && !isSubscribed) {
        results.skipped++
        continue
      }

      // Get tracked repos for this user
      const { data: repos } = await supabase
        .from('tracked_repos')
        .select('repo_full_name')
        .eq('user_id', profile.id)
        .eq('active', true)

      if (!repos || repos.length === 0) {
        results.skipped++
        continue
      }

      // Check if digest already exists for this date
      const { data: existingDigest } = await supabase
        .from('digests')
        .select('id')
        .eq('user_id', profile.id)
        .eq('date', dateStr)
        .single()

      if (existingDigest) {
        results.skipped++
        continue
      }

      const repoNames = repos.map(r => r.repo_full_name)

      // Fetch activity
      const activity = await fetchDayActivity(
        profile.github_access_token,
        profile.github_username,
        repoNames,
        yesterday
      )

      // Generate digest
      const bullets = await generateDigest({
        ...activity,
        date: dateStr,
        username: profile.github_username,
      })

      // Save digest
      await supabase.from('digests').insert({
        user_id: profile.id,
        date: dateStr,
        bullets,
        raw_activity: activity,
        commit_count: activity.commits.length,
        pr_count: activity.prs.length,
        review_count: activity.reviews.length,
      })

      // Send email (lazy import to avoid module-level initialization errors)
      const emailTo = profile.digest_email || profile.email
      if (emailTo && process.env.RESEND_API_KEY && process.env.RESEND_API_KEY !== 'PLACEHOLDER_GET_FROM_RESEND') {
        const { sendDigestEmail } = await import('@/lib/email')
        await sendDigestEmail({
          to: emailTo,
          username: profile.github_username,
          date: dateStr,
          bullets,
          commitCount: activity.commits.length,
          prCount: activity.prs.length,
          reviewCount: activity.reviews.length,
        })

        // Mark as sent
        await supabase.from('digests')
          .update({ email_sent_at: new Date().toISOString() })
          .eq('user_id', profile.id)
          .eq('date', dateStr)
      }

      results.processed++
    } catch (err) {
      console.error(`Error processing user ${profile.id}:`, err)
      results.errors++
    }
  }

  return NextResponse.json({ ok: true, date: dateStr, results })
}

// Allow GET for manual testing in dev
export async function GET(request: NextRequest) {
  if (process.env.NODE_ENV !== 'development') {
    return NextResponse.json({ error: 'Not allowed' }, { status: 403 })
  }
  return POST(request)
}
