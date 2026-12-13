import Image from 'next/image'
import Rail, { RailItem } from '../ui/Rail'
import TextLink from '../ui/TextLink'
import { dropCover, dropDateLong } from '../../lib/drops'
import type { Drop } from '../../types'

/** Rago's strip of sales: square image, small title, date, "View lots". */
export default function DropRail({ drops, label }: { drops: Drop[]; label: string }) {
  if (drops.length === 0) return null
  return (
    <Rail label={label}>
      {drops.map((d) => {
        const img = dropCover(d)
        const href = `/drops/${d.slug.current}`
        return (
          <RailItem key={d._id}>
            <a href={href} className="block">
              <div className="relative aspect-square bg-s-bg-sub overflow-hidden">
                {img && <Image src={img} alt="" fill sizes="250px" className="object-cover hover:scale-[1.03] transition-transform duration-700" />}
              </div>
            </a>
            <div className="mt-3 text-center">
              <p className="text-[13px] font-semibold uppercase tracking-[0.12em] text-s-fg leading-snug">{d.title}</p>
              <p className="mt-1 text-[13px] text-s-fg opacity-80">{dropDateLong(d.opensAt)}</p>
              <TextLink href={`${href}#lots`} className="inline-block mt-3">View lots</TextLink>
            </div>
          </RailItem>
        )
      })}
    </Rail>
  )
}
