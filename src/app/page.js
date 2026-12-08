import Certificate from '@/app/components/home/Certificate'
import QuickPicks from '@/app/components/home/QuickPicks'
import HomeGlobe from '@/app/components/globe/HomeGlobe'

export default function Home() {
  return (
    <div className="flex flex-col items-center gap-6 sm:gap-8 pt-2 sm:pt-6 pb-12 text-center">
      <h1 className="sr-only">Meridian</h1>

      <p className="font-serif italic text-2xl sm:text-3xl" style={{ color: 'var(--muted)' }}>
        A calmer way to understand the market
      </p>

      {/* The globe rises behind the certificate: the certificate overlaps
          the lower half of the globe. */}
      <div className="home-stage">
        <HomeGlobe className="home-globe-slot" />
        <div className="home-certificate">
          <Certificate />
        </div>
      </div>

      <QuickPicks />
    </div>
  )
}
