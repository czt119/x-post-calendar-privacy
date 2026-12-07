const LocalHistory = (() => {
  const modeKey = handle => 'local:' + handle;
  const prefix = handle => 'post:' + handle + ':';

  async function enabled(handle) {
    const name = modeKey(handle);
    return (await chrome.storage.local.get(name))[name] !== false;
  }

  function setEnabled(handle, value) {
    return chrome.storage.local.set({ [modeKey(handle)]:value });
  }

  async function read(handle) {
    const storage = chrome.storage.local;
    const keys = storage.getKeys ? await storage.getKeys() : Object.keys(await storage.get(null));
    const names = keys.filter(k => k.startsWith(prefix(handle)));
    const records = await storage.get(names);
    const oldest = CalendarData.range(CalendarData.shift(new Date(), -12)).start;
    const expired = names.filter(k => Date.parse(records[k]?.created_at) < oldest);
    if (expired.length) await storage.remove(expired);
    const posts = Object.values(records).filter(post => Date.parse(post.created_at) >= oldest);
    return new Map(posts.map(post => [post.id, post]));
  }

  function extract(article, handle) {
    const time = article.querySelector('a[href*="/status/"] time[datetime]');
    const link = time?.closest('a');
    const match = link?.pathname.match(/^\/([\w]+)\/status\/(\d+)\/?$/);
    if (!match || match[1].toLowerCase() !== handle || link.origin !== location.origin) return;
    if (article.querySelector('[data-testid="quoteTweet"],[data-testid="replyingTo"],[data-testid="promotedIndicator"],[data-testid="icon-lock"]')) return;
    if (article.querySelectorAll('time[datetime]').length > 1 ||
        article.querySelectorAll('[data-testid="User-Name"]').length > 1) return;
    if (article.querySelectorAll('[data-testid="tweetText"]').length > 1) return;
    const context = article.querySelector('[data-testid="socialContext"]');
    if (context && !/^(Pinned|已置顶|置顶|已釘選|固定済み)$/i.test(context.innerText.trim())) return;
    const body = article.querySelector('[data-testid="tweetText"]');
    const header = article.innerText.split(body?.innerText || '\n\n')[0];
    if (/(^|\n)\s*(Replying to\b|正在回复|回复\s*@|回覆\s*@|正在回覆|返信先[：:]|Quote\s*$|引用\s*$)/im.test(header)) return;
    if (article.querySelector('[role="link"] [data-testid="User-Name"]')) return;
    const created = Date.parse(time.dateTime);
    if (!Number.isFinite(created) || created >= Date.now()) return;
    const text = body?.innerText.trim();
    if (!text && !article.querySelector('[data-testid="tweetPhoto"],[data-testid="videoPlayer"]')) return;
    return { id:match[2], author_id:handle, created_at:time.dateTime, text:text || '', media_only:!text };
  }

  function visible(s) {
    const oldest = CalendarData.range(CalendarData.shift(new Date(), -12)).start;
    const posts = [];
    const line = innerHeight / 3;
    let nearest = Infinity;
    let readingDate = null;
    for (const article of s.main.querySelectorAll('section article[data-testid="tweet"]')) {
      const rect = article.getBoundingClientRect();
      if (!rect.width || !rect.height || rect.bottom <= 0 || rect.top >= innerHeight) continue;
      const post = extract(article, s.handle);
      if (!post || Date.parse(post.created_at) < oldest) continue;
      post.anchorY = Math.round(window.scrollY + rect.top);
      posts.push(post);
      // Pinned posts remain in history but should not move the calendar.
      if (article.querySelector('[data-testid="socialContext"]')) continue;
      const distance = Math.max(rect.top - line, line - rect.bottom, 0);
      if (distance < nearest) {
        nearest = distance;
        readingDate = new Date(post.created_at);
      }
    }
    return { posts, readingDate };
  }

  async function collect(s, visiblePosts) {
    if (s.paused || s.saving) return;
    const additions = {};
    for (const post of visiblePosts) {
      const previous = s.records.get(post.id);
      if (previous?.text === post.text && previous.anchorY === post.anchorY) continue;
      additions[prefix(s.handle) + post.id] = post;
    }
    const posts = Object.values(additions);
    if (!posts.length) return;
    s.saving = true;
    try {
      await chrome.storage.local.set(additions);
      for (const post of posts) s.records.set(post.id, post);
      return true;
    } finally {
      s.saving = false;
    }
  }

  return { enabled, setEnabled, read, visible, collect, modeKey };
})();
