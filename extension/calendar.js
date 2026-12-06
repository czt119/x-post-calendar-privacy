const CalendarData = (() => {
  const pad = n => String(n).padStart(2, '0');
  function key(date) {
    return [date.getFullYear(), pad(date.getMonth() + 1), pad(date.getDate())].join('-');
  }

  function shift(date, months) {
    return new Date(date.getFullYear(), date.getMonth() + months, 1);
  }

  function range(month, now = new Date()) {
    const first = shift(now, -12);
    first.setDate(Math.min(now.getDate(), new Date(now.getFullYear(), now.getMonth() - 11, 0).getDate()));
    const start = Math.max(+first, +shift(month, 0));
    const end = Math.min(+shift(month, 1), +now);
    return { start, end };
  }

  function group(posts, author, interval) {
    const days = new Map();
    const seen = new Set();
    for (const post of posts) {
      const time = Date.parse(post.created_at);
      if (post.author_id !== author || post.referenced_tweets?.length || seen.has(post.id)) continue;
      if (!(time >= interval.start && time < interval.end)) continue;
      seen.add(post.id);
      const day = key(new Date(time));
      if (!days.has(day)) days.set(day, []);
      days.get(day).push(post);
    }
    for (const list of days.values()) {
      list.sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
    }
    return days;
  }

  function status(date, interval, days, state) {
    if (+date < interval.start || +date >= interval.end) return 'unknown';
    if (state === 'partial') return days.has(key(date)) ? 'posts' : 'unknown';
    if (state !== 'complete') return state;
    return days.has(key(date)) ? 'posts' : 'empty';
  }

  return { key, shift, range, group, status };
})();

if (typeof module !== 'undefined') module.exports = CalendarData;
