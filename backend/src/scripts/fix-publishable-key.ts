import { ExecArgs } from '@medusajs/framework/types'
import { Modules, ContainerRegistrationKeys } from '@medusajs/framework/utils'

/**
 * Ensures the storefront's publishable API key is linked to a sales channel,
 * and that products are available in that channel. Run with:
 *   npx medusa exec ./src/scripts/fix-publishable-key.ts
 */
export default async function fixPublishableKey({ container }: ExecArgs) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const link = container.resolve(ContainerRegistrationKeys.LINK)
  const apiKeyModule = container.resolve(Modules.API_KEY)
  const salesChannelModule = container.resolve(Modules.SALES_CHANNEL)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)

  // ── 1. Find (or create) the default sales channel ───────────────────────────
  let [channel] = await salesChannelModule.listSalesChannels({})
  if (!channel) {
    channel = await salesChannelModule.createSalesChannels({ name: 'Default Sales Channel' })
    logger.info(`Created sales channel: ${channel.id}`)
  }
  logger.info(`Sales channel: ${channel.name} (${channel.id})`)

  // ── 2. Find publishable keys ─────────────────────────────────────────────────
  const pubKeys = await apiKeyModule.listApiKeys({ type: 'publishable' })
  if (pubKeys.length === 0) {
    logger.error('No publishable API key exists. Create one in Medusa admin or via script.')
    return
  }

  for (const key of pubKeys) {
    // Check existing link
    const { data: existing } = await query.graph({
      entity: 'api_key',
      fields: ['id', 'sales_channels.id'],
      filters: { id: key.id },
    })
    const linked = existing[0]?.sales_channels?.length ?? 0
    if (linked > 0) {
      logger.info(`Key ${key.redacted ?? key.id} already linked to ${linked} channel(s) — OK`)
      continue
    }
    await link.create({
      [Modules.API_KEY]: { publishable_key_id: key.id },
      [Modules.SALES_CHANNEL]: { sales_channel_id: channel.id },
    })
    logger.info(`Linked key ${key.redacted ?? key.id} → ${channel.name}`)
  }

  // ── 3. Ensure all products are in the sales channel ─────────────────────────
  const { data: products } = await query.graph({
    entity: 'product',
    fields: ['id', 'title', 'status', 'sales_channels.id'],
  })
  for (const p of products) {
    if (!p.sales_channels?.some((sc: { id: string }) => sc.id === channel.id)) {
      await link.create({
        [Modules.PRODUCT]: { product_id: p.id },
        [Modules.SALES_CHANNEL]: { sales_channel_id: channel.id },
      })
      logger.info(`Added product "${p.title}" → ${channel.name}`)
    }
  }
  logger.info(`Checked ${products.length} product(s) — done`)
}
