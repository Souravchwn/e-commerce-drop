import { ExecArgs } from '@medusajs/framework/types'
import { ContainerRegistrationKeys } from '@medusajs/framework/utils'
import { updateRegionsWorkflow } from '@medusajs/medusa/core-flows'

/**
 * Enables the system payment provider (`pp_system_default`) on every region.
 * Required so the Stripe webhook can complete carts into real Medusa orders
 * (payment settles on Stripe; the system provider just marks it in Medusa).
 * Idempotent — run once per environment:
 *   npx medusa exec ./src/scripts/setup-order-flow.ts
 */
export default async function setupOrderFlow({ container }: ExecArgs) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)

  const { data: regions } = await query.graph({
    entity: 'region',
    fields: ['id', 'name', 'payment_providers.id'],
  })

  if (!regions.length) {
    logger.error('No regions exist — create a region first (seed script or admin UI).')
    return
  }

  for (const region of regions) {
    const providerIds: string[] = (region.payment_providers ?? []).map(
      (p: { id: string }) => p.id,
    )
    if (providerIds.includes('pp_system_default')) {
      logger.info(`Region "${region.name}" already has pp_system_default — OK`)
      continue
    }
    await updateRegionsWorkflow(container).run({
      input: {
        selector: { id: region.id },
        update: { payment_providers: [...providerIds, 'pp_system_default'] },
      },
    })
    logger.info(`Enabled pp_system_default on region "${region.name}"`)
  }

  logger.info('Order flow setup complete — Stripe webhook can now create Medusa orders.')
}
