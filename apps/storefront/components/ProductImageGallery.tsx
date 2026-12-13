'use client'

import { useState } from 'react'
import Image from 'next/image'

type ImageItem = { url: string; alt: string }

/** Lot gallery: a column of thumbnails beside one large image on a grey ground. */
export default function ProductImageGallery({
  images,
  isSold,
}: {
  images: ImageItem[]
  isSold: boolean
}) {
  const [active, setActive] = useState(0)

  if (images.length === 0) {
    return (
      <div className="aspect-square bg-s-bg-sub flex items-center justify-center">
        <span className="text-xs text-s-muted uppercase tracking-widest">No image</span>
      </div>
    )
  }

  return (
    <div className="flex flex-col-reverse sm:flex-row gap-3 sm:gap-5">
      {images.length > 1 && (
        <div className="flex sm:flex-col gap-2 sm:w-16 flex-shrink-0">
          {images.map((img, i) => (
            <button
              key={i}
              onClick={() => setActive(i)}
              aria-label={`Show image ${i + 1}`}
              aria-current={active === i}
              className={`relative w-14 h-14 sm:w-16 sm:h-16 bg-s-bg-sub overflow-hidden transition-opacity ${
                active === i ? 'opacity-100 ring-1 ring-s-fg' : 'opacity-50 hover:opacity-90'
              }`}
            >
              <Image src={img.url} alt="" fill sizes="64px" className="object-cover" />
            </button>
          ))}
        </div>
      )}

      <div className={`group relative w-full sm:flex-1 aspect-square lg:aspect-auto lg:h-[calc(100vh-148px)] lg:min-h-[420px] lg:max-h-[780px] bg-s-bg-sub overflow-hidden ${isSold ? 'grayscale opacity-70' : ''}`}>
        <Image
          src={images[active].url}
          alt={images[active].alt}
          fill
          priority
          sizes="(max-width: 1024px) 100vw, 55vw"
          className="object-cover transition-transform duration-[1200ms] ease-out sm:group-hover:scale-[1.06]"
        />
        {images.length > 1 && (
          <span className="absolute bottom-3 right-3 bg-black/55 text-white backdrop-blur-sm text-[10px] tabular-nums tracking-[0.14em] px-2.5 py-1">
            {String(active + 1).padStart(2, '0')} / {String(images.length).padStart(2, '0')}
          </span>
        )}
        {isSold && (
          <span className="absolute top-0 left-0 bg-s-red text-white text-[10px] font-semibold uppercase tracking-[0.12em] px-3 py-1.5">
            Sold
          </span>
        )}
      </div>
    </div>
  )
}
