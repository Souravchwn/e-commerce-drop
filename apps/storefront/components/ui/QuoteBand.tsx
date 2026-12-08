import Image from 'next/image'

/** Full-bleed image with a centred serif quote, e.g. wall text under a lot. */
export default function QuoteBand({
  image,
  quote,
  attribution,
}: {
  image?: string | null
  quote: string
  attribution?: string | null
}) {
  return (
    <section className="relative isolate overflow-hidden bg-neutral-900 text-white min-h-[90svh] flex items-center">
      {image && (
        <Image src={image} alt="" fill sizes="100vw" className="object-cover -z-10" />
      )}
      <div className="absolute inset-0 -z-10 bg-black/45" />
      <div className="max-w-3xl mx-auto px-5 sm:px-10 py-24 sm:py-36 text-center w-full">
        <blockquote className="font-serif text-3xl sm:text-5xl leading-[1.1]">{quote}</blockquote>
        {attribution && <p className="mt-8 text-sm font-semibold tracking-wide">{attribution}</p>}
      </div>
    </section>
  )
}
