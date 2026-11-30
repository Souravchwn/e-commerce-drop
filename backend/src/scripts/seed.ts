import { ExecArgs } from '@medusajs/framework/types'
import { ContainerRegistrationKeys, Modules } from '@medusajs/framework/utils'
import {
  createApiKeysWorkflow,
  createRegionsWorkflow,
  createSalesChannelsWorkflow,
  linkSalesChannelsToApiKeyWorkflow,
  updateStoresWorkflow,
} from '@medusajs/medusa/core-flows'
import { writeFileSync } from 'fs'
import { join } from 'path'

/**
 * Bootstraps an empty Medusa database for Gallery Drop. Idempotent.
 *   pnpm --filter backend seed
 *
 * - USD store currency + default sales channel
 * - "United States" region (USD) with pp_system_default enabled — the Stripe
 *   webhook completes carts with it (money settles on Stripe, not Medusa)
 * - a storefront publishable key linked to the sales channel; a newly created
 *   token is written to backend/.publishable-key (gitignored) — put it in
 *   apps/storefront/.env.local as NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY
 *
 * Products are NOT created here: Sanity is the source of truth. After this,
 * run the storefront's catalog sync (POST /api/admin/sync-products).
 */
export default async function seed({ container }: ExecArgs) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const storeModule = container.resolve(Modules.STORE)
  const salesChannelModule = container.resolve(Modules.SALES_CHANNEL)
  const regionModule = container.resolve(Modules.REGION)
  const apiKeyModule = container.resolve(Modules.API_KEY)

  // ── Sales channel ────────────────────────────────────────────────────────────
  let [channel] = await salesChannelModule.listSalesChannels({})
  if (!channel) {
    const { result } = await createSalesChannelsWorkflow(container).run({
      input: { salesChannelsData: [{ name: 'Default Sales Channel' }] },
    })
    channel = result[0]
    logger.info(`Created sales channel ${channel.id}`)
  }

  // ── Store: USD + default channel ─────────────────────────────────────────────
  const [store] = await storeModule.listStores({}, { relations: ['supported_currencies'] })
  await updateStoresWorkflow(container).run({
    input: {
      selector: { id: store.id },
      update: {
        supported_currencies: [{ currency_code: 'usd', is_default: true }],
        default_sales_channel_id: channel.id,
      },
    },
  })
  logger.info('Store set to USD')

  // ── Region ───────────────────────────────────────────────────────────────────
  const regions = await regionModule.listRegions({ currency_code: 'usd' })
  if (!regions.length) {
    await createRegionsWorkflow(container).run({
      input: {
        regions: [{
          name: 'United States',
          currency_code: 'usd',
          countries: ['us'],
          payment_providers: ['pp_system_default'],
        }],
      },
    })
    logger.info('Created region "United States" (USD, pp_system_default)')
  } else {
    logger.info(`Region exists: ${regions[0].name} — run setup-order-flow.ts if pp_system_default is missing`)
  }

  // ── Publishable key ──────────────────────────────────────────────────────────
  const [existingKey] = await apiKeyModule.listApiKeys({ type: 'publishable' })
  const activeKey = existingKey && !existingKey.revoked_at ? existingKey : undefined
  let keyId = activeKey?.id
  if (!activeKey) {
    const { result } = await createApiKeysWorkflow(container).run({
      input: { api_keys: [{ title: 'Storefront', type: 'publishable', created_by: '' }] },
    })
    keyId = result[0].id
    writeFileSync(join(process.cwd(), '.publishable-key'), result[0].token, 'utf8')
    logger.info('Created publishable key → written to backend/.publishable-key')
  } else {
    // Publishable keys are public (sent from browsers) and stored readable.
    writeFileSync(join(process.cwd(), '.publishable-key'), activeKey.token, 'utf8')
    logger.info('Publishable key exists → token written to backend/.publishable-key')
  }
  await linkSalesChannelsToApiKeyWorkflow(container).run({
    input: { id: keyId!, add: [channel.id] },
  }).catch((err) => logger.warn(`link key→channel: ${(err as Error).message}`))

  logger.info('Seed complete. Next: create the service user and run the catalog sync.')
}
