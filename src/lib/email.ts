import { Resend } from 'resend'

function getResend() {
  const key = process.env.RESEND_API_KEY
  if (!key || key.startsWith('PLACEHOLDER')) {
    throw new Error('Resend API key not configured')
  }
  return new Resend(key)
}

interface DigestEmailProps {
  to: string
  username: string
  date: string
  bullets: string[]
  commitCount: number
  prCount: number
  reviewCount: number
}

export async function sendDigestEmail({
  to,
  username,
  date,
  bullets,
  commitCount,
  prCount,
  reviewCount,
}: DigestEmailProps) {
  const bulletsHtml = bullets
    .map(b => `<li style="margin: 8px 0; font-size: 16px; line-height: 1.5;">${b}</li>`)
    .join('\n')

  const stats = []
  if (commitCount > 0) stats.push(`${commitCount} commit${commitCount > 1 ? 's' : ''}`)
  if (prCount > 0) stats.push(`${prCount} PR${prCount > 1 ? 's' : ''}`)
  if (reviewCount > 0) stats.push(`${reviewCount} review${reviewCount > 1 ? 's' : ''}`)
  const statsText = stats.join(' · ') || 'No activity'

  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>GitDigest — ${date}</title>
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #0d1117; margin: 0; padding: 0;">
  <div style="max-width: 560px; margin: 0 auto; padding: 40px 20px;">
    
    <!-- Header -->
    <div style="margin-bottom: 32px;">
      <div style="font-size: 20px; font-weight: 700; color: #e6edf3; letter-spacing: -0.5px;">
        ⚡ GitDigest
      </div>
      <div style="font-size: 13px; color: #8b949e; margin-top: 4px;">
        Your standup summary for ${date}
      </div>
    </div>

    <!-- Main card -->
    <div style="background: #161b22; border: 1px solid #30363d; border-radius: 12px; padding: 28px;">
      <div style="font-size: 13px; color: #8b949e; margin-bottom: 16px; text-transform: uppercase; letter-spacing: 0.5px; font-weight: 600;">
        What you shipped
      </div>
      <ul style="margin: 0; padding: 0 0 0 20px; color: #e6edf3;">
        ${bulletsHtml}
      </ul>

      <div style="margin-top: 24px; padding-top: 20px; border-top: 1px solid #21262d;">
        <span style="font-size: 13px; color: #8b949e;">${statsText}</span>
      </div>
    </div>

    <!-- CTA -->
    <div style="text-align: center; margin-top: 28px;">
      <a href="${process.env.NEXT_PUBLIC_APP_URL}/dashboard" 
         style="display: inline-block; background: #238636; color: #fff; text-decoration: none; padding: 10px 20px; border-radius: 6px; font-size: 14px; font-weight: 500;">
        View full history →
      </a>
    </div>

    <!-- Footer -->
    <div style="margin-top: 32px; text-align: center; font-size: 12px; color: #484f58;">
      <a href="${process.env.NEXT_PUBLIC_APP_URL}/settings" style="color: #8b949e; text-decoration: none;">Manage preferences</a>
      &nbsp;·&nbsp;
      <a href="${process.env.NEXT_PUBLIC_APP_URL}/settings?unsubscribe=true" style="color: #8b949e; text-decoration: none;">Unsubscribe</a>
    </div>

  </div>
</body>
</html>
`

  const resend = getResend()
  const { data, error } = await resend.emails.send({
    from: 'GitDigest <digest@gitdigest.dev>',
    to,
    subject: `Your standup for ${date} ⚡`,
    html,
  })

  if (error) {
    throw new Error(`Failed to send email: ${error.message}`)
  }

  return data
}
