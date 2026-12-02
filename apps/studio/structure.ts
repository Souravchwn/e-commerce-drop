import type { StructureBuilder, StructureResolverContext } from 'sanity/structure'

const STATUS_VIEWS = [
  { title: '🟢  Live',           filter: 'status == "live"'                           },
  { title: '⏳  Upcoming',       filter: 'status == "upcoming"'                       },
  { title: '🔒  Reserved / Hold', filter: 'status in ["reserved", "admin_hold"]'       },
  { title: '✅  Sold',           filter: 'status == "sold"'                           },
] as const

/** Same editor (Edit + Storefront Preview) for every product list. */
const productEditor = (S: StructureBuilder) => (id: string) =>
  S.document()
    .documentId(id)
    .schemaType('product')
    .views([
      S.view.form().title('Edit'),
      S.view.component(StorefrontPreview).title('Storefront Preview'),
    ])

export function structure(S: StructureBuilder, _ctx: StructureResolverContext) {
  return S.list()
    .title('Galeria Xolo')
    .items([

      /* ── Products ─────────────────────────────────────────────── */
      S.listItem()
        .title('Products')
        .schemaType('product')
        .child(
          S.list()
            .title('Products')
            .items([

              /* All Products — default ordered by dropDate desc */
              S.listItem()
                .title('All Products')
                .child(
                  S.documentList()
                    .title('All Products')
                    .filter('_type == "product"')
                    .defaultOrdering([{ field: 'dropDate', direction: 'desc' }])
                    .child(productEditor(S)),
                ),

              S.divider(),

              /* Status-filtered sub-lists */
              ...STATUS_VIEWS.map(({ title, filter }) =>
                S.listItem()
                  .title(title)
                  .child(
                    S.documentList()
                      .title(title)
                      .filter(`_type == "product" && ${filter}`)
                      .defaultOrdering([{ field: 'dropDate', direction: 'desc' }])
                      .child(productEditor(S)),
                  ),
              ),
            ]),
        ),

      /* ── Drops — each opens with 5–7 pieces ───────────────────── */
      S.listItem()
        .title('Drops')
        .schemaType('drop')
        .child(
          S.documentTypeList('drop')
            .title('Drops')
            .defaultOrdering([{ field: 'opensAt', direction: 'desc' }])
            .child((dropId) =>
              S.list()
                .title('Drop')
                .items([
                  S.listItem().title('Edit drop').child(S.document().schemaType('drop').documentId(dropId)),
                  S.listItem()
                    .title('Pieces in this drop')
                    .child(
                      S.documentList()
                        .title('Pieces')
                        .filter('_type == "product" && drop._ref == $dropId')
                        .params({ dropId })
                        .child(productEditor(S)),
                    ),
                ]),
            ),
        ),

      /* ── Categories — back-office only ───────────────────────── */
      S.documentTypeListItem('category').title('Categories'),

      S.divider(),

      /* ── Site Settings — singleton ───────────────────────────── */
      S.listItem()
        .title('Site Settings')
        .id('siteSettings')
        .child(
          S.document()
            .schemaType('siteSettings')
            .documentId('siteSettings')
            .title('Site Settings'),
        ),
    ])
}

/* ─── Storefront preview iframe pane ─────────────────────────────────────── */
import React from 'react'

function StorefrontPreview({ document: doc }: { document: { displayed: { slug?: { current?: string } } } }) {
  const slug = doc?.displayed?.slug?.current
  if (!slug) {
    return React.createElement(
      'div',
      {
        style: {
          display:        'flex',
          alignItems:     'center',
          justifyContent: 'center',
          height:         '100%',
          color:          '#767676',
          fontSize:       '13px',
        },
      },
      'Save the document first to see a preview.',
    )
  }

  const baseUrl = process.env.SANITY_STUDIO_STOREFRONT_URL ?? 'http://localhost:3000'
  const url     = `${baseUrl}/products/${slug}`

  return React.createElement(
    'div',
    { style: { height: '100%', display: 'flex', flexDirection: 'column' } },
    React.createElement(
      'div',
      {
        style: {
          padding:      '8px 12px',
          background:   '#141414',
          borderBottom: '1px solid #2C2C2C',
          fontSize:     '11px',
          color:        '#767676',
          fontFamily:   'monospace',
        },
      },
      url,
    ),
    React.createElement('iframe', {
      src:    url,
      style:  { flex: 1, border: 'none', background: '#0D0D0D' },
      title:  'Storefront preview',
    }),
  )
}
