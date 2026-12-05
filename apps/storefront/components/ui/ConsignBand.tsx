import Image from 'next/image'
import TextLink from './TextLink'

/**
 * "Complimentary evaluations" band: a wide picture, then a centred line and a link.
 * With no picture set it shows up to three of the gallery's own pieces on grey.
 */
export default function ConsignBand({
  image,
  fallback,
  title,
  text,
}: {
  image?: string | null
  fallback: string[]
  title: string
  text: string
}) {
  return (
    <section>
      <div className="relative h-[70svh] min-h-[360px] bg-s-bg-sub overflow-hidden">
        {image ? (
          <Image src={image} alt="" fill sizes="100vw" className="object-cover" />
        ) : (
          <div className="absolute inset-0 flex items-end justify-center gap-6 sm:gap-16 px-5">
            {fallback.slice(0, 3).map((src) => (
              <div key={src} className="relative h-[85%] w-1/3 max-w-[300px]">
                <Image src={src} alt="" fill sizes="300px" className="object-contain object-bottom" />
              </div>
            ))}
          </div>
        )}
      </div>
      <div className="max-w-3xl mx-auto px-5 py-14 sm:py-20 text-center">
        <h2 className="font-serif text-3xl sm:text-5xl text-s-fg leading-tight">{title}</h2>
        <p className="mt-3 font-serif text-2xl sm:text-3xl text-s-muted">{text}</p>
        <p className="mt-8"><TextLink href="/contact">Contact us</TextLink></p>
      </div>
    </section>
  )
}
