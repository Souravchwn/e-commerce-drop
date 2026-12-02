import { defineField, defineType } from 'sanity'

/**
 * A drop: a small release of 5–7 one-of-one pieces that opens at a set time.
 * Before `opensAt` the storefront shows it as an upcoming drop (preview only);
 * from `opensAt` its live pieces can be bought on /shop.
 *
 * Purchasability is still decided per piece by the product's own Status and
 * Drop Date fields. Set each piece's Drop Date to this drop's opening time.
 */
export const dropSchema = defineType({
  name:  'drop',
  title: 'Drop',
  type:  'document',

  fields: [
    defineField({
      name:  'number',
      title: 'Drop number',
      type:  'number',
      description: 'Shown as "Drop 01", "Drop 02"… Must be unique.',
      validation: (R) => R.required().integer().positive(),
    }),
    defineField({
      name:  'title',
      title: 'Title',
      type:  'string',
      description: 'Short exhibition-style name, e.g. "Marble & Bronze".',
      validation: (R) => R.required().max(60),
    }),
    defineField({
      name:  'slug',
      title: 'URL Slug',
      type:  'slug',
      options: { source: (doc) => `drop-${String((doc as { number?: number }).number ?? '').padStart(2, '0')}-${(doc as { title?: string }).title ?? ''}`, maxLength: 96 },
      validation: (R) => R.required(),
    }),
    defineField({
      name:  'opensAt',
      title: 'Opens at (UTC)',
      type:  'datetime',
      description: 'When the drop goes live and the Shop opens. Give every piece in this drop the same Drop Date.',
      options: { dateFormat: 'YYYY-MM-DD', timeFormat: 'HH:mm', timeStep: 15 },
      validation: (R) => R.required(),
    }),
    defineField({
      name:  'summary',
      title: 'Summary',
      type:  'text',
      rows:  3,
      description: 'One or two sentences shown on the drop page and in alert emails.',
      validation: (R) => R.max(320),
    }),
    defineField({
      name:  'cover',
      title: 'Cover image (optional)',
      type:  'image',
      options: { hotspot: true },
      description: 'Defaults to the first piece’s image when empty.',
    }),
  ],

  orderings: [
    { title: 'Opening date, newest first', name: 'opensAtDesc', by: [{ field: 'opensAt', direction: 'desc' }] },
  ],

  preview: {
    select: { number: 'number', title: 'title', opensAt: 'opensAt', media: 'cover.asset' },
    prepare({ number, title, opensAt, media }) {
      const n = `Drop ${String(number ?? '').padStart(2, '0')}`
      const date = opensAt
        ? new Date(opensAt).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'UTC' }) + ' UTC'
        : 'No date'
      const state = opensAt && new Date(opensAt).getTime() <= Date.now() ? 'Open' : 'Upcoming'
      return { title: `${n} · ${title ?? ''}`, subtitle: `${state} · ${date}`, media }
    },
  },
})
