if (typeof importScripts === 'function') importScripts('calendar.js', 'history-data.js');

// Serialize edits from different tabs so simultaneous visits don't overwrite each other.
let pendingHistory = Promise.resolve();
function enqueue(message, reply = () => {}) {
  const now = Date.now();
  pendingHistory = pendingHistory.then(async () => {
    const { postHistory = { entries:[], paused:false } } = await chrome.storage.local.get('postHistory');
    const next = HistoryData.edit(postHistory, message, now);
    if (next) await chrome.storage.local.set({ postHistory:next });
  }).then(() => reply(true), () => reply(false));
}

chrome.runtime.onInstalled?.addListener(() => enqueue({ action:'upgrade' }));

chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (message.type === 'postHistory' && sender.origin === 'https://x.com' && sender.tab) {
    enqueue(message, reply);
    return true;
  }
  if (message.type === 'openPost' && sender.origin === 'https://x.com' && sender.tab) {
    const { handle, id } = message;
    if (!/^\w{1,15}$/.test(handle) || !/^\d{1,22}$/.test(id)) return;
    chrome.tabs.create({
      url: 'https://x.com/' + handle + '/status/' + id,
      windowId: sender.tab.windowId, openerTabId: sender.tab.id, active: true
    }).then(() => reply(true), () => reply(false));
    return true;
  }
});

chrome.webNavigation.onHistoryStateUpdated.addListener(({ tabId, frameId }) => {
  if (frameId === 0) chrome.tabs.sendMessage(tabId, { type: 'navigate' }).catch(() => {});
}, { url: [{ hostEquals: 'x.com' }] });
