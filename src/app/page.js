export default function Home() {
  return (
    <div className="flex flex-col items-center justify-center h-full mt-32 gap-3">
      <h2 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
        Search a stock to get started
      </h2>
      <p style={{ color: 'var(--text-muted)' }}>
        Use the search bar above or click a ticker in your watchlist
      </p>
    </div>
  )
}