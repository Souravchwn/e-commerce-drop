import { defineField, defineType } from 'sanity'

/**
 * Back-office category (e.g. Sculpture, Antiquities). Used for organising the
 * catalogue in the Studio; not shown on the storefront while drops are small.
 */
export const categorySchema = defineType({
  name:  'category',
  title: 'Category',
  type:  'document',
  fields: [
    defineField({ name: 'title', title: 'Title', type: 'string', validation: (R) => R.required().max(60) }),
    defineField({ name: 'slug',  title: 'Slug',  type: 'slug', options: { source: 'title', maxLength: 64 }, validation: (R) => R.required() }),
    defineField({ name: 'description', title: 'Internal notes', type: 'text', rows: 2 }),
  ],
  preview: { select: { title: 'title', subtitle: 'description' } },
})
