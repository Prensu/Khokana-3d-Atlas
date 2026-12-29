import { useEffect, useRef, type KeyboardEvent, type ReactNode } from 'react'

type Props = { label: string; onClose: () => void; children: ReactNode }

// A window on top of the page. The keyboard stays inside until it closes.
export function Modal({ label, onClose, children }: Props) {
  const box = useRef<HTMLElement>(null)
  useEffect(() => {
    // Remember the button that opened the window, so focus can return to it.
    const opener = document.activeElement
    box.current?.focus()
    return () => {
      if (opener instanceof HTMLElement) opener.focus()
    }
  }, [])
  function keepFocus(e: KeyboardEvent) {
    if (e.key !== 'Tab') return
    const items = box.current!.querySelectorAll<HTMLElement>('button, a[href]')
    const first = items[0],
      last = items[items.length - 1],
      now = document.activeElement
    // Past the last item go back to the first, and the other way round.
    if (e.shiftKey && (now === first || now === box.current)) {
      e.preventDefault()
      last.focus()
    } else if (!e.shiftKey && now === last) {
      e.preventDefault()
      first.focus()
    }
  }
  return (
    <div className="shade" onClick={onClose}>
      <article
        ref={box}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        className="paper"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={keepFocus}
      >
        {children}
      </article>
    </div>
  )
}
