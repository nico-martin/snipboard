import { selectArea } from './selection.js'
import nunito from '@fontsource/nunito/files/nunito-latin-700-normal.woff2?inline'
import nunitoSans from '@fontsource/nunito-sans/files/nunito-sans-latin-600-normal.woff2?inline'

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: 'delayed', title: 'Capture in 5 seconds', contexts: ['action'],
  })
})

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === 'delayed') startSelection(tab.id, true)
})
chrome.action.onClicked.addListener(tab => startSelection(tab.id, false))

async function startSelection(tabId, delayed) {
  try {
    await chrome.action.setBadgeText({ tabId, text: '' })
    await chrome.action.setTitle({ tabId, title: '' })
    await chrome.scripting.executeScript({
      target: { tabId }, func: selectArea, args: [nunito, nunitoSans, delayed],
    })
  } catch {
    // Chrome blocks script injection on internal pages and the Web Store.
    await chrome.action.setTitle({ tabId, title: 'Cannot select an area on this page' })
    await chrome.action.setBadgeBackgroundColor({ tabId, color: '#B42336' })
    await chrome.action.setBadgeText({ tabId, text: '!' })
  }
}

chrome.runtime.onMessage.addListener((message, sender, respond) => {
  if (!sender.tab) return
  if (message.type === 'countdown') {
    const tabId = sender.tab.id
    chrome.action.setBadgeBackgroundColor({ tabId, color: '#00796B' })
    chrome.action.setBadgeText({ tabId, text: message.text })
    return
  }
  if (message.type !== 'capture') return
  capture(sender.tab).then(
    image => respond({ image }),
    () => respond({ error: 'Capture failed. Try again.' }),
  )
  return true
})

async function capture(tab) {
  const { windowId } = tab
  // captureVisibleTab targets a window's active tab, not a specific tab ID.
  const assertActive = async () => {
    const [active] = await chrome.tabs.query({ active: true, windowId })
    if (active?.id !== tab.id) throw new Error('Tab changed')
  }
  await assertActive()
  const screenshot = await chrome.tabs.captureVisibleTab(windowId, { format: 'png' })
  await assertActive()

  return screenshot
}
