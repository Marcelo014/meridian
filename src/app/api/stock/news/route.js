import { alpacaDataFetch } from '@/lib/alpaca'
import { isMockMarket, mockNews } from '@/lib/mockMarket'

export const dynamic = 'force-dynamic'

export async function GET(request) {
  const { searchParams } = new URL(request.url)
  const ticker = searchParams.get('ticker')

  if (!ticker) {
    return Response.json({ error: 'Ticker is required' }, { status: 400 })
  }

  if (isMockMarket()) {
    return Response.json({ articles: mockNews(ticker.toUpperCase()), sample: true })
  }

  try {
    const res = await alpacaDataFetch(
      `/v1beta1/news?symbols=${ticker.toUpperCase()}&limit=6&sort=desc`
    )

    if (!res.ok) {
      return Response.json({ articles: [] })
    }

    const data = await res.json()
    const news = data.news || []

    const articles = news.map(article => ({
      id: article.id,
      headline: article.headline,
      source: article.source ?? article.author ?? 'Unknown',
      url: article.url,
      time: formatTime(article.created_at),
    }))

    return Response.json({ articles })
  } catch (error) {
    console.error('News fetch error:', error)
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