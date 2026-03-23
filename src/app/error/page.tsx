import Link from 'next/link'

export default function ErrorPage() {
  return (
    <div className="min-h-screen bg-[#0d1117] text-white flex items-center justify-center">
      <div className="text-center">
        <div className="text-4xl mb-4">⚠️</div>
        <h1 className="text-2xl font-bold mb-2">Something went wrong</h1>
        <p className="text-[#8b949e] mb-6">Authentication failed. Please try again.</p>
        <Link href="/" className="text-[#58a6ff] hover:underline">← Back to home</Link>
      </div>
    </div>
  )
}
