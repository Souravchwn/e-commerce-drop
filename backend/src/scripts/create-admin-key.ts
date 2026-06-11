import { ExecArgs } from '@medusajs/framework/types'
import { Modules, ContainerRegistrationKeys } from '@medusajs/framework/utils'
import { writeFileSync } from 'fs'
import { join } from 'path'

/**
 * Creates a fresh admin secret API key and writes it to .admin-key (gitignored).
 * Run: npx medusa exec ./src/scripts/create-admin-key.ts
 */
export default async function createAdminKey({ container }: ExecArgs) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const apiKeyModule = container.resolve(Modules.API_KEY)
  const userModule = container.resolve(Modules.USER)

  const [user] = await userModule.listUsers({})
  const createdBy = user?.id ?? 'system'

  const key = await apiKeyModule.createApiKeys({
    title: 'storefront-server',
    type: 'secret',
    created_by: createdBy,
  })

  // Token is only available at creation time. Write to a local file, never log it.
  writeFileSync(join(process.cwd(), '.admin-key'), key.token, 'utf8')
  logger.info(`Created secret key ${key.redacted} → written to backend/.admin-key`)
}
