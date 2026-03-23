export interface GitHubRepo {
  id: number
  full_name: string
  name: string
  owner: { login: string }
  private: boolean
  description: string | null
  updated_at: string
}

export interface GitHubCommit {
  sha: string
  commit: {
    message: string
    author: { name: string; date: string }
  }
  html_url: string
}

export interface GitHubPR {
  id: number
  number: number
  title: string
  state: string
  html_url: string
  created_at: string
  updated_at: string
  merged_at: string | null
  body: string | null
}

export interface GitHubReview {
  id: number
  state: string
  submitted_at: string
  body: string | null
  pull_request_url: string
}

export async function fetchUserRepos(accessToken: string): Promise<GitHubRepo[]> {
  const repos: GitHubRepo[] = []
  let page = 1

  while (page <= 3) { // max 3 pages = 300 repos
    const resp = await fetch(
      `https://api.github.com/user/repos?per_page=100&page=${page}&sort=updated&type=all`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          Accept: 'application/vnd.github.v3+json',
        },
      }
    )
    if (!resp.ok) break
    const data = await resp.json()
    if (!Array.isArray(data) || data.length === 0) break
    repos.push(...data)
    page++
  }

  return repos
}

export async function fetchDayActivity(
  accessToken: string,
  username: string,
  repos: string[],
  date: Date
): Promise<{
  commits: { repo: string; sha: string; message: string; url: string }[]
  prs: { repo: string; number: number; title: string; state: string; url: string; action: string }[]
  reviews: { repo: string; prTitle: string; state: string; body: string }[]
}> {
  const startOfDay = new Date(date)
  startOfDay.setHours(0, 0, 0, 0)
  const endOfDay = new Date(date)
  endOfDay.setHours(23, 59, 59, 999)

  const since = startOfDay.toISOString()
  const until = endOfDay.toISOString()

  const commits: { repo: string; sha: string; message: string; url: string }[] = []
  const prs: { repo: string; number: number; title: string; state: string; url: string; action: string }[] = []
  const reviews: { repo: string; prTitle: string; state: string; body: string }[] = []

  for (const repoFullName of repos) {
    const headers = {
      Authorization: `Bearer ${accessToken}`,
      Accept: 'application/vnd.github.v3+json',
    }

    // Fetch commits by this user
    try {
      const commitResp = await fetch(
        `https://api.github.com/repos/${repoFullName}/commits?author=${username}&since=${since}&until=${until}&per_page=50`,
        { headers }
      )
      if (commitResp.ok) {
        const commitData = await commitResp.json()
        if (Array.isArray(commitData)) {
          for (const c of commitData) {
            commits.push({
              repo: repoFullName,
              sha: c.sha.substring(0, 7),
              message: c.commit?.message?.split('\n')[0] || '',
              url: c.html_url,
            })
          }
        }
      }
    } catch { /* ignore per-repo errors */ }

    // Fetch PRs created/updated by this user
    try {
      const prResp = await fetch(
        `https://api.github.com/repos/${repoFullName}/pulls?state=all&per_page=30&sort=updated&direction=desc`,
        { headers }
      )
      if (prResp.ok) {
        const prData = await prResp.json()
        if (Array.isArray(prData)) {
          for (const pr of prData) {
            const updatedAt = new Date(pr.updated_at)
            const createdAt = new Date(pr.created_at)
            if (pr.user?.login !== username) continue
            
            if (createdAt >= startOfDay && createdAt <= endOfDay) {
              prs.push({
                repo: repoFullName,
                number: pr.number,
                title: pr.title,
                state: pr.state,
                url: pr.html_url,
                action: 'opened',
              })
            } else if (pr.merged_at && new Date(pr.merged_at) >= startOfDay && new Date(pr.merged_at) <= endOfDay) {
              prs.push({
                repo: repoFullName,
                number: pr.number,
                title: pr.title,
                state: 'merged',
                url: pr.html_url,
                action: 'merged',
              })
            } else if (updatedAt < startOfDay) {
              break // sorted by updated desc, no point going further
            }
          }
        }
      }
    } catch { /* ignore */ }

    // Fetch reviews submitted by this user
    try {
      const prListResp = await fetch(
        `https://api.github.com/repos/${repoFullName}/pulls?state=all&per_page=20&sort=updated&direction=desc`,
        { headers }
      )
      if (prListResp.ok) {
        const prList = await prListResp.json()
        if (Array.isArray(prList)) {
          for (const pr of prList.slice(0, 10)) {
            const reviewResp = await fetch(
              `https://api.github.com/repos/${repoFullName}/pulls/${pr.number}/reviews`,
              { headers }
            )
            if (reviewResp.ok) {
              const reviewData = await reviewResp.json()
              if (Array.isArray(reviewData)) {
                for (const review of reviewData) {
                  if (review.user?.login !== username) continue
                  const reviewDate = new Date(review.submitted_at)
                  if (reviewDate >= startOfDay && reviewDate <= endOfDay) {
                    reviews.push({
                      repo: repoFullName,
                      prTitle: pr.title,
                      state: review.state,
                      body: (review.body || '').substring(0, 200),
                    })
                  }
                }
              }
            }
          }
        }
      }
    } catch { /* ignore */ }
  }

  return { commits, prs, reviews }
}
