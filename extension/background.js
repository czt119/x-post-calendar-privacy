// Serialize edits from different tabs so simultaneous visits don't overwrite each other.
let pendingHistory = Promise.resolve();
async function editHistory({ action, post, id, paused }) {
  const { postHistory = { entries:[], paused:false } } = await chrome.storage.local.get('postHistory');
  switch (action) {
    case 'visit':
      if (postHistory.paused) return;
      postHistory.entries = postHistory.entries.filter(entry => entry.id !== post.id);
      postHistory.entries.unshift({ ...post, visited:Date.now() });
      postHistory.entries.length = Math.min(1000, postHistory.entries.length);
      break;
    case 'delete':
      postHistory.entries = postHistory.entries.filter(entry => entry.id !== id);
      break;
    case 'clear':
      postHistory.entries = [];
      break;
    case 'pause':
      postHistory.paused = paused;
      break;
    default: return;
  }
  await chrome.storage.local.set({ postHistory });
}

chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (message.type === 'postHistory' && sender.origin === 'https://x.com' && sender.tab) {
    pendingHistory = pendingHistory.then(() => editHistory(message)).then(() => reply(true), () => reply(false));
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
