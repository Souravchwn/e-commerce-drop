'use client'

import { useEffect } from 'react'
import { clearCartAction } from '../app/actions'

/** Empties the cart cookie once, after the payment has gone through. */
export default function ClearCartOnMount() {
  useEffect(() => { clearCartAction().catch(() => {}) }, [])
  return null
}
