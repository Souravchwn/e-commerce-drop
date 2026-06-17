// Server-to-server bridge: the Medusa admin dashboard calls these backend
// routes (session-authenticated), and the backend forwards to the Next.js
// storefront's admin APIs using the shared ADMIN_API_SECRET.
// Reservation data lives in Supabase and release logic (Sanity + cache busting)
// lives in the storefront — the backend never duplicates it.

export async function storefrontAdminFetch(
  path: string,
  init: RequestInit = {},
): Promise<Response> {
  const base = process.env.STOREFRONT_URL
  const secret = process.env.ADMIN_API_SECRET
  if (!base || !secret) {
    throw new Error('STOREFRONT_URL / ADMIN_API_SECRET not set in backend .env')
  }
  return fetch(`${base}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${secret}`,
      ...(init.headers as Record<string, string>),
    },
  })
}
