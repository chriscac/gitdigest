import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET() {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { data: digests } = await supabase
      .from('digests')
      .select('id, date, bullets, commit_count, pr_count, review_count, email_sent_at, created_at')
      .eq('user_id', user.id)
      .order('date', { ascending: false })
      .limit(14)

    return NextResponse.json({ digests: digests || [] })
  } catch (err) {
    console.error('Error:', err)
    return NextResponse.json({ error: 'Failed to fetch digests' }, { status: 500 })
  }
}
