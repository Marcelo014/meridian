export async function GET(request) {
  const { searchParams } = new URL(request.url)
  const ticker = searchParams.get('ticker')

  if (!ticker) {
    return Response.json({ error: 'Ticker is required' }, { status: 400 })
  }

  try {
    const res = await fetch(
      `https://api.polygon.io/v2/reference/news?ticker=${ticker.toUpperCase()}&limit=6&order=desc&apiKey=${process.env.POLYGON_API_KEY}`
    )
    const data = await res.json()

    const articles = (data.results || []).map(article => ({
      id: article.id,
      headline: article.title,
      source: article.publisher?.name ?? 'Unknown',
      url: article.article_url,
      time: formatTime(article.published_utc),
    }))

    return Response.json({ articles })
  } catch (error) {
    return Response.json({ error: 'Failed to fetch news' }, { status: 500 })
  }
}

function formatTime(utc) {
  if (!utc) return ''
  const diff = Math.floor((Date.now() - new Date(utc).getTime()) / 1000 / 60)
  if (diff < 60) return `${diff}m ago`
  if (diff < 1440) return `${Math.floor(diff / 60)}h ago`
  return `${Math.floor(diff / 1440)}d ago`
}