import { loadEnv, defineConfig } from '@medusajs/framework/utils'

loadEnv(process.env.NODE_ENV || 'development', process.cwd())

const isProd = process.env.NODE_ENV === 'production'

// Never run production with the placeholder secrets — tokens would be forgeable.
function requiredSecret(name: 'JWT_SECRET' | 'COOKIE_SECRET'): string {
  const value = process.env[name]
  if (value && value.length >= 32) return value
  if (isProd) throw new Error(`${name} must be set (>= 32 chars) in production`)
  return 'dev-only-insecure-secret-change-me'
}

// Local Docker Postgres has no TLS; hosted Postgres (Supabase, RDS…) needs it.
const dbUrl = process.env.DATABASE_URL ?? ''
const dbIsLocal = /localhost|127\.0\.0\.1/.test(dbUrl)

export default defineConfig({
  projectConfig: {
    databaseUrl: process.env.DATABASE_URL,
    databaseDriverOptions: {
      ssl: dbIsLocal || process.env.DATABASE_SSL === 'false'
        ? false
        : { rejectUnauthorized: process.env.DATABASE_SSL_REJECT_UNAUTHORIZED === 'true' },
    },
    redisUrl:  process.env.REDIS_URL, // optional — omit to use in-memory store
    http: {
      storeCors:  process.env.STORE_CORS  ?? 'http://localhost:3000',
      adminCors:  process.env.ADMIN_CORS  ?? 'http://localhost:7001',
      authCors:   process.env.AUTH_CORS   ?? 'http://localhost:3000,http://localhost:7001',
      jwtSecret:    requiredSecret('JWT_SECRET'),
      cookieSecret: requiredSecret('COOKIE_SECRET'),
    },
  },

  admin: {
    // Disable built-in admin in production if using a custom admin UI
    disable: process.env.DISABLE_MEDUSA_ADMIN === 'true',
    backendUrl: process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL ?? 'http://localhost:9000',
  },

  modules: [
    // Stripe payment provider — v2 nested-provider syntax
    {
      resolve: '@medusajs/medusa/payment',
      options: {
        providers: [
          {
            resolve: '@medusajs/payment-stripe',
            id: 'stripe',
            options: {
              apiKey:        process.env.STRIPE_SECRET_KEY,
              webhookSecret: process.env.STRIPE_WEBHOOK_SECRET,
              capture:       true,
            },
          },
        ],
      },
    },
  ],
})
