import Anthropic from '@anthropic-ai/sdk'

const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
})

interface ActivityData {
  commits: { repo: string; sha: string; message: string }[]
  prs: { repo: string; number: number; title: string; state: string; action: string }[]
  reviews: { repo: string; prTitle: string; state: string }[]
  date: string
  username: string
}

export async function generateDigest(activity: ActivityData): Promise<string[]> {
  const { commits, prs, reviews, date, username } = activity

  if (commits.length === 0 && prs.length === 0 && reviews.length === 0) {
    return ['No GitHub activity found for yesterday — looks like a day off! 🏖️']
  }

  const activityText = []

  if (commits.length > 0) {
    activityText.push(`COMMITS (${commits.length} total):`)
    commits.slice(0, 15).forEach(c => {
      activityText.push(`- [${c.repo}] ${c.sha}: ${c.message}`)
    })
  }

  if (prs.length > 0) {
    activityText.push(`\nPULL REQUESTS (${prs.length} total):`)
    prs.forEach(pr => {
      activityText.push(`- [${pr.repo}] #${pr.number} ${pr.action.toUpperCase()}: "${pr.title}" (${pr.state})`)
    })
  }

  if (reviews.length > 0) {
    activityText.push(`\nCODE REVIEWS (${reviews.length} total):`)
    reviews.forEach(r => {
      activityText.push(`- [${r.repo}] ${r.state} review on: "${r.prTitle}"`)
    })
  }

  const prompt = `You are a technical writer helping a developer prepare for their daily standup.

The developer's GitHub username is: ${username}
Date being summarized: ${date}

Here is their raw GitHub activity from that day:

${activityText.join('\n')}

Generate exactly 3 standup bullets that:
1. Are written in past tense ("Shipped X", "Fixed Y", "Reviewed Z")
2. Group related commits into coherent themes (don't list every commit)
3. Sound natural and human — like how a developer would actually say it at standup
4. Include the repo name only when context requires it
5. Are concise — max 15 words each

Return ONLY a JSON array of 3 strings, nothing else. Example format:
["Shipped the auth middleware refactor", "Fixed pagination bug in the dashboard", "Reviewed 2 PRs for the API team"]`

  const message = await client.messages.create({
    model: 'claude-haiku-4-5',
    max_tokens: 500,
    messages: [
      {
        role: 'user',
        content: prompt,
      },
    ],
  })

  const content = message.content[0]
  if (content.type !== 'text') {
    throw new Error('Unexpected response type from Claude')
  }

  try {
    // Extract JSON array from response
    const text = content.text.trim()
    const jsonMatch = text.match(/\[[\s\S]*\]/)
    if (!jsonMatch) throw new Error('No JSON array found')
    
    const bullets = JSON.parse(jsonMatch[0]) as string[]
    if (!Array.isArray(bullets) || bullets.length === 0) {
      throw new Error('Invalid bullets array')
    }
    
    return bullets.slice(0, 3)
  } catch {
    // Fallback: generate basic bullets
    const fallbackBullets: string[] = []
    
    if (commits.length > 0) {
      fallbackBullets.push(`Made ${commits.length} commit${commits.length > 1 ? 's' : ''} across ${new Set(commits.map(c => c.repo)).size} repo${new Set(commits.map(c => c.repo)).size > 1 ? 's' : ''}`)
    }
    if (prs.length > 0) {
      fallbackBullets.push(`${prs[0].action.charAt(0).toUpperCase() + prs[0].action.slice(1)} ${prs.length} PR${prs.length > 1 ? 's' : ''}`)
    }
    if (reviews.length > 0) {
      fallbackBullets.push(`Reviewed ${reviews.length} PR${reviews.length > 1 ? 's' : ''}`)
    }
    
    return fallbackBullets.length > 0 ? fallbackBullets : ['Active on GitHub yesterday']
  }
}
