import { selectArea } from './selection.js'
import nunito from '@fontsource/nunito/files/nunito-latin-700-normal.woff2?inline'
import nunitoSans from '@fontsource/nunito-sans/files/nunito-sans-latin-600-normal.woff2?inline'

chrome.action.onClicked.addListener(async ({ id: tabId }) => {
  try {
    await chrome.action.setBadgeText({ tabId, text: '' })
    await chrome.action.setTitle({ tabId, title: '' })
    await chrome.scripting.executeScript({
      target: { tabId }, func: selectArea, args: [nunito, nunitoSans],
    })
  } catch {
    // Chrome blocks script injection on internal pages and the Web Store.
    await chrome.action.setTitle({ tabId, title: 'Cannot select an area on this page' })
    await chrome.action.setBadgeBackgroundColor({ tabId, color: '#B42336' })
    await chrome.action.setBadgeText({ tabId, text: '!' })
  }
})

chrome.runtime.onMessage.addListener((message, sender, respond) => {
  if (message.type !== 'capture' || !sender.tab) return
  capture(sender.tab, message.rect).then(
    image => respond({ image }),
    () => respond({ error: 'Capture failed. Try again.' }),
  )
  return true
})

async function capture(tab, rect) {
  const { windowId } = tab
  // captureVisibleTab targets a window's active tab, not a specific tab ID.
  const assertActive = async () => {
    const [active] = await chrome.tabs.query({ active: true, windowId })
    if (active?.id !== tab.id) throw new Error('Tab changed')
  }
  await assertActive()
  const screenshot = await chrome.tabs.captureVisibleTab(windowId, { format: 'png' })
  await assertActive()

  const bitmap = await createImageBitmap(await (await fetch(screenshot)).blob())
  try {
    const scaleX = bitmap.width / rect.viewportWidth
    const scaleY = bitmap.height / rect.viewportHeight
    const x = Math.round(rect.left * scaleX)
    const y = Math.round(rect.top * scaleY)
    const w = Math.round(rect.right * scaleX) - x
    const h = Math.round(rect.bottom * scaleY) - y
    const canvas = new OffscreenCanvas(w, h)
    canvas.getContext('2d').drawImage(bitmap, x, y, w, h, 0, 0, w, h)
    // Chrome runtime messaging uses JSON, so send the crop as a data URL.
    const blob = await canvas.convertToBlob()
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result)
      reader.onerror = () => reject(reader.error)
      reader.readAsDataURL(blob)
    })
  } finally {
    bitmap.close()
  }
}
