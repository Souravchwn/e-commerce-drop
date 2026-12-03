import Image from 'next/image'
import Link from 'next/link'

/** Editorial band set from /admin/settings: a full-bleed picture with a solid text box on one side. */
export default function FeatureBand({
  image,
  title,
  text,
  linkLabel,
  href,
}: {
  image?: string | null
  title: string
  text?: string | null
  linkLabel?: string | null
  href?: string | null
}) {
  return (
    <section className="relative isolate min-h-[90svh] flex items-center bg-neutral-800">
      {image && <Image src={image} alt="" fill sizes="100vw" className="object-cover -z-10" />}
      <div className="w-full max-w-[1500px] mx-auto px-5 sm:px-10 py-16 flex justify-end">
        <div className="bg-s-fg text-s-bg w-full sm:max-w-md p-8 sm:p-10 text-center">
          <h2 className="font-serif text-3xl sm:text-4xl leading-tight">{title}</h2>
          {text && <p className="mt-5 text-sm leading-relaxed opacity-90">{text}</p>}
          {href && linkLabel && (
            <Link href={href} className="text-link inline-block mt-7 hover:opacity-70">
              {linkLabel}
            </Link>
          )}
        </div>
      </div>
    </section>
  )
}
