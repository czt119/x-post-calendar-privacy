chrome.runtime.onMessage.addListener((message, sender, reply) => {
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
