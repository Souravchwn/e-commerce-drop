'use client'

import { useRef } from 'react'
import { useFormStatus } from 'react-dom'

/**
 * A submit button that asks first, in the site's own dialog instead of the browser's confirm box.
 * Put it inside a <form action={serverAction}>. With no `confirm` it is a plain submit button
 * that shows a busy label while the action runs.
 */
export default function ConfirmButton({
  children, className, confirm, confirmLabel = 'Yes, continue', busy = 'Working…', danger,
}: {
  children: React.ReactNode
  className?: string
  confirm?: { title: string; body?: string }
  confirmLabel?: string
  busy?: string
  danger?: boolean
}) {
  const { pending } = useFormStatus()
  const dialog = useRef<HTMLDialogElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)

  if (!confirm) {
    return <button disabled={pending} className={`${className ?? ''} disabled:opacity-50`}>{pending ? busy : children}</button>
  }

  return (
    <>
      <button type="button" ref={trigger} disabled={pending} onClick={() => dialog.current?.showModal()}
        className={`${className ?? ''} disabled:opacity-50`}>
        {pending ? busy : children}
      </button>
      <dialog
        ref={dialog}
        onClick={(e) => { if (e.target === dialog.current) dialog.current?.close() }}
        className="m-auto w-[min(26rem,92vw)] border border-s-fg bg-s-bg p-0 text-s-fg backdrop:bg-black/50"
      >
        <div className="p-6">
          <h2 className="font-serif text-2xl">{confirm.title}</h2>
          {confirm.body && <p className="mt-2 text-sm text-s-muted">{confirm.body}</p>}
          <div className="mt-6 flex justify-end gap-3">
            <button type="button" autoFocus onClick={() => dialog.current?.close()}
              className="border border-s-border px-4 py-2 text-2xs font-semibold uppercase tracking-[0.18em] hover:border-s-fg">
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                dialog.current?.close()
                trigger.current?.form?.requestSubmit()
              }}
              className={`px-4 py-2 text-2xs font-semibold uppercase tracking-[0.18em] text-white hover:opacity-80 ${danger ? 'bg-s-red' : 'bg-s-fg !text-s-bg'}`}
            >
              {confirmLabel}
            </button>
          </div>
        </div>
      </dialog>
    </>
  )
}
