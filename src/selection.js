// Chrome serializes this function into the tab's isolated world.
export function selectArea(nunito, nunitoSans, delayed) {
  globalThis.dismissSnipNotice?.()
  if (globalThis.cancelSnip) {
    globalThis.cancelSnip()
    if (!delayed) return
  }

  // Use bundled fonts even on pages that block external font requests.
  const fonts = [nunito, nunitoSans].map((url, index) => {
    const bytes = Uint8Array.from(atob(url.split(',')[1]), c => c.charCodeAt(0))
    const face = new FontFace(index ? 'Snipboard Sans' : 'Snipboard', bytes, {
      weight: index ? '600' : '700',
    })
    document.fonts.add(face)
    return face
  })
  const host = document.createElement('div')
  host.popover = 'manual'
  host.style.cssText = `
    all: initial !important; position: fixed !important; inset: 0 !important;
    display: block !important; cursor: crosshair !important;
    user-select: none !important; touch-action: none !important;
    pointer-events: auto !important; overflow: hidden !important;
  `
  const root = host.attachShadow({ mode: 'closed' })
  root.innerHTML = `
    <style>
      :host::backdrop { background: transparent; }
      dialog {
        all: initial; display: block; position: fixed; inset: 0;
        cursor: crosshair; user-select: none; touch-action: none; overflow: hidden;
      }
      dialog::backdrop { background: transparent; }
      #frame {
        --surface: #fff; --ink: #15171C; --secondary: #53616B; --rule: #DFE5E8;
        --teal: #00796B; --edge: #fff; --key: #F7F9FA;
        --success: #226443; --complete: #E8F5ED; --error: #B42336; --failed: #FDECEF;
      }
      @media (prefers-color-scheme: dark) {
        #frame {
          --surface: #1B2128; --ink: #EFF4F6; --secondary: #AAB9C4; --rule: #35404B;
          --teal: #58D6C0; --edge: #11161C; --key: #232C35;
          --success: #89DEB2; --complete: #163A2C; --error: #FFABB4; --failed: #48242F;
        }
      }
      #box {
        position: absolute; pointer-events: none;
        box-shadow: 0 0 0 200vmax #11161C70;
      }
      #box.active {
        box-shadow: 0 0 0 2px var(--teal), 0 0 0 3px var(--edge), 0 0 0 200vmax #11161C70;
      }
      #tip {
        position: absolute; top: 24px; left: 50%; transform: translateX(-50%);
        width: max-content; max-width: calc(100% - 24px); box-sizing: border-box;
        color: var(--ink); background: var(--surface); padding: 12px 16px; border-radius: 12px;
        border: 1px solid var(--rule); box-shadow: 0 4px 16px #11161C26;
        font: 700 14px/20px Snipboard, system-ui; pointer-events: none;
        align-items: center; gap: 12px;
      }
      #tip:not([hidden]) { display: flex; }
      svg { flex: none; color: var(--teal); }
      small { color: var(--secondary); font: 600 13px/18px 'Snipboard Sans', system-ui; white-space: nowrap; }
      kbd { font: inherit; background: var(--key); padding: 2px 6px; border: 1px solid var(--rule); border-radius: 6px; }
      #tip.success { color: var(--success); background: var(--complete); }
      #tip.error { color: var(--error); background: var(--failed); }
      #tip[class] svg { color: inherit; }
    </style>
    <div id="frame">
      <div id="box"></div>
      <div id="tip" role="status">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
             stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M9 4H6Q4 4 4 6V9 M15 4H18Q20 4 20 6V9 M4 15V18Q4 20 6 20H9 M15 20H18Q20 20 20 18V15 M9 12H15 M12 9V15"/>
        </svg>
        <span>Drag to copy an area</span>
        <small><kbd>Esc</kbd> to cancel</small>
      </div>
    </div>`
  const box = root.getElementById('box')
  const tip = root.getElementById('tip')
  const events = new AbortController()
  const options = { capture: true, signal: events.signal }
  let start
  let timer
  let frozen
  let dialog

  function badge(text) {
    chrome.runtime.sendMessage({ type: 'countdown', text }).catch(() => {})
  }

  function stopTimer() {
    if (!timer) return
    clearInterval(timer)
    timer = undefined
    badge('')
  }

  function cancel() {
    stopTimer()
    events.abort()
    hideOverlay()
    for (const font of fonts) document.fonts.delete(font)
    if (globalThis.cancelSnip === cancel) delete globalThis.cancelSnip
    if (globalThis.dismissSnipNotice === cancel) delete globalThis.dismissSnipNotice
  }

  function notify(text, success = false) {
    events.abort()
    frozen?.remove()
    frozen = undefined
    box.remove()
    tip.hidden = false
    tip.className = success ? 'success' : 'error'
    tip.querySelector('small').remove()
    tip.querySelector('path').setAttribute('d', success
      ? 'M5 12L10 17L20 7'
      : 'M12 3L22 21H2Z M12 10V14 M12 17V17.1')
    tip.querySelector('span').textContent = text
    host.style.setProperty('pointer-events', 'none', 'important')
    if (!host.isConnected) {
      document.documentElement.append(host)
      host.showPopover()
    }
    delete globalThis.cancelSnip
    globalThis.dismissSnipNotice = cancel
    setTimeout(cancel, success ? 1500 : 5000)
  }

  function showOverlay() {
    document.documentElement.append(host)
    host.showPopover()
    // A native modal makes even a top-layer popover outside it inert.
    // Test actual hit targeting so this also covers dialogs inside shadow DOM.
    if (document.elementFromPoint(innerWidth / 2, innerHeight / 2) !== host) {
      host.hidePopover()
      dialog = document.createElement('dialog')
      dialog.setAttribute('aria-label', 'Select an area to copy')
      root.append(dialog)
      dialog.append(root.getElementById('frame'))
      dialog.addEventListener('cancel', event => {
        event.preventDefault()
        cancel()
      }, options)
      dialog.showModal()
    }
  }

  function hideOverlay() {
    if (dialog) {
      // Closing explicitly restores focus to the site's previous dialog.
      dialog.close()
      dialog.replaceWith(root.getElementById('frame'))
      dialog = undefined
    }
    host.remove()
  }

  async function snapshot() {
    const result = await chrome.runtime.sendMessage({ type: 'capture' })
    if (result.error) throw new Error(result.error)
    const blob = await (await fetch(result.image)).blob()
    return createImageBitmap(blob)
  }

  async function freeze() {
    stopTimer()
    try {
      const bitmap = await snapshot()
      if (events.signal.aborted) {
        bitmap.close()
        return
      }
      frozen = document.createElement('canvas')
      frozen.width = bitmap.width
      frozen.height = bitmap.height
      frozen.style.cssText = 'position:absolute; inset:0; width:100%; height:100%; pointer-events:none'
      frozen.getContext('bitmaprenderer').transferFromImageBitmap(bitmap)
      box.before(frozen)
      tip.querySelector('span').textContent = 'Page frozen · Drag to copy'
      showOverlay()
    } catch {
      if (!events.signal.aborted) notify('Could not freeze the page. Try again.')
    }
  }

  async function crop(rect) {
    const source = frozen ?? await snapshot()
    try {
      const scaleX = source.width / rect.viewportWidth
      const scaleY = source.height / rect.viewportHeight
      const x = Math.round(rect.left * scaleX)
      const y = Math.round(rect.top * scaleY)
      const w = Math.round(rect.right * scaleX) - x
      const h = Math.round(rect.bottom * scaleY) - y
      const canvas = new OffscreenCanvas(w, h)
      canvas.getContext('2d').drawImage(source, x, y, w, h, 0, 0, w, h)
      return canvas.convertToBlob()
    } finally {
      if (source instanceof ImageBitmap) source.close()
    }
  }

  globalThis.cancelSnip = cancel
  if (!navigator.clipboard?.write) {
    notify('Clipboard access requires a secure page (HTTPS).')
    return
  }

  function update(event) {
    const x = Math.max(0, Math.min(innerWidth, event.clientX))
    const y = Math.max(0, Math.min(innerHeight, event.clientY))
    const left = Math.min(start.clientX, x)
    const top = Math.min(start.clientY, y)
    const right = Math.max(start.clientX, x)
    const bottom = Math.max(start.clientY, y)
    Object.assign(box.style, {
      left: `${left}px`, top: `${top}px`,
      width: `${right - left}px`, height: `${bottom - top}px`,
    })
    return { left, top, right, bottom, viewportWidth: innerWidth, viewportHeight: innerHeight }
  }

  window.addEventListener('keydown', event => {
    if (!host.isConnected && event.key !== 'Escape') return
    event.preventDefault()
    event.stopImmediatePropagation()
    if (event.key === 'Escape') cancel()
  }, options)
  // Docking DevTools resizes and blurs the page. The idle overlay adapts
  // automatically, but a drag already in progress may have stale coordinates.
  for (const type of ['blur', 'resize']) {
    window.addEventListener(type, event => {
      if (event.target === window && (start || (frozen && type === 'resize'))) cancel()
    }, options)
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) cancel()
  }, options)
  for (const type of ['pointercancel', 'pagehide']) {
    window.addEventListener(type, cancel, options)
  }
  host.addEventListener('wheel', event => event.preventDefault(), { ...options, passive: false })
  host.addEventListener('contextmenu', event => {
    event.preventDefault()
    cancel()
  }, options)
  host.addEventListener('pointerdown', event => {
    event.preventDefault()
    event.stopPropagation()
    if (event.button !== 0 || start) return
    start = event
    box.classList.add('active')
    ;(dialog ?? host).setPointerCapture(event.pointerId)
    tip.hidden = true
    update(event)
  }, options)
  host.addEventListener('pointermove', event => {
    event.stopPropagation()
    if (event.pointerId === start?.pointerId) update(event)
  }, options)
  host.addEventListener('pointerup', async event => {
    event.stopPropagation()
    if (event.pointerId !== start?.pointerId) return
    const rect = update(event)
    if (rect.right === rect.left || rect.bottom === rect.top) {
      start = undefined
      box.classList.remove('active')
      tip.hidden = false
      return
    }
    // Wait for the browser to paint the page without the selection.
    hideOverlay()
    if (!frozen) {
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    }
    if (events.signal.aborted) return
    try {
      const blob = await crop(rect)
      if (events.signal.aborted) return
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
      if (!events.signal.aborted) notify('Screenshot copied', true)
    } catch {
      if (!events.signal.aborted) notify('Could not copy the screenshot. Try again.')
    }
  }, options)

  if (!delayed) return showOverlay()

  // Keep the page untouched until capture so CSS hover and tooltips still work.
  let remaining = 5
  badge(String(remaining))
  timer = setInterval(() => {
    remaining -= 1
    if (remaining === 0) freeze()
    else badge(String(remaining))
  }, 1000)
}
