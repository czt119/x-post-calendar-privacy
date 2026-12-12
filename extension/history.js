const PostHistory = (() => {
  const key = CalendarData.key;
  const styles = `
    .history {display:flex;flex-direction:column;padding:0;max-height:calc(100dvh - var(--top) - 28px);overflow:hidden;--muted:color-mix(in srgb,currentColor 68%,transparent)}
    .history header {position:relative;padding:10px 10px 6px 16px;flex-wrap:nowrap;gap:2px}
    .history:has(.actions[aria-expanded=true]) {min-height:155px}
    .history strong {font-size:clamp(16px,1.4vw,20px);line-height:1.25;margin-right:auto;letter-spacing:-.35px}
    .actions {font-weight:700;letter-spacing:1px;min-width:34px}
    .options {position:absolute;right:10px;top:48px;z-index:3;padding:6px;border-radius:14px;background:var(--surface);box-shadow:0 2px 18px #68768450;border:1px solid var(--line)}
    .options button {display:block;text-align:start;width:100%;padding:9px 14px;font-weight:600}
    .danger {color:#f4212e}
    .filters {display:flex;border-bottom:1px solid var(--line)}
    .filters button {flex:1;position:relative;border-radius:0;padding:10px 0 12px;color:var(--muted);font-weight:600}
    .filters button[aria-pressed=true] {color:inherit;font-weight:700}
    .filters button[aria-pressed=true]::after {content:"";position:absolute;bottom:0;left:30%;width:40%;height:4px;background:#1d9bf0;border-radius:4px}
    .entry.profile .preview {color:var(--muted);font-size:13px}
    .entries {overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#8797a455 transparent}
    h3 {font-size:13px;color:var(--muted);margin:0;padding:10px 16px 5px}
    .entry {position:relative;display:grid;grid-template-columns:40px minmax(0,1fr) auto;gap:0 10px;padding:11px 16px;align-items:start}
    .entry:hover,.entry:focus-within {background:#8797a413}
    .entry a {color:inherit;font-weight:400}
    .avatar,.author,.remove {z-index:1}
    .avatar {display:grid;place-items:center;width:40px;height:40px;border-radius:50%;background:#1d9bf021;grid-row:1/3;overflow:hidden}
    .avatar img {width:100%;height:100%;object-fit:cover}
    .author {width:fit-content;max-width:100%}
    .author:hover b {text-decoration:underline}
    .author b,.author span,.preview {display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .author b {font-size:15px}
    .author span {font-size:13px;color:var(--muted)}
    .preview {grid-column:2/4;margin-top:3px}
    .preview::after {content:"";position:absolute;inset:0}
    .entry time {text-align:end;white-space:pre-line;font-variant-numeric:tabular-nums}
    .remove {position:absolute;left:22px;top:52px;opacity:0;font-size:18px;line-height:18px;padding:2px 7px}
    .entry:hover .remove,.entry:focus-within .remove {opacity:1}
    .more {display:block;width:100%;padding:14px;color:var(--blue);border-radius:0}
    .empty {margin:0;color:var(--muted);padding:12px 16px 24px}
    .error:not(:empty) {padding:6px 16px}
    .history [hidden] {display:none!important}
    .history header .note {font-size:11px;max-width:5em;text-align:center}
    .history .tool {display:grid;place-items:center;width:34px;height:34px;padding:6px;flex:none}
    .tool svg {width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
    .tool[aria-expanded=true],.tool.active,.day-chip {color:var(--blue);background:#1d9bf018}
    .search {display:flex;align-items:center;border-radius:22px;border:1px solid var(--line);margin:5px 14px;padding:0 5px 0 13px;background:#8797a411}
    .search:focus-within {border-color:var(--blue);box-shadow:0 0 0 1px var(--blue)}
    .search input {flex:1;min-width:0;color:inherit;outline:none;background:transparent;border:0;font:inherit;height:36px;padding:0}
    .search input::placeholder {color:var(--muted)}
    .clear-search {font-size:19px;line-height:18px}
    .history-calendar {padding:0 13px 10px;border-bottom:1px solid var(--line);overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;flex:0 0 auto;max-height:max(92px,calc(100dvh - var(--top) - 245px))}
    .history-calendar .nav {margin:10px 0 4px}
    .history-calendar .note {text-align:center;margin-top:8px}
    .history-calendar .today:not(.selected) {box-shadow:inset 0 0 0 1px var(--blue);border-radius:50%;opacity:1}
    .history-calendar .empty-day {opacity:.55}
    .history-calendar .picker {max-height:215px;overflow:auto}
    .summary {display:flex;align-items:center;justify-content:space-between;padding:8px 14px 2px;gap:4px;font-size:13px;color:var(--muted)}
    .summary span {margin-left:auto}
    .day-chip {font-weight:600;padding:4px 10px}
    .entry mark {background:#ffd54f85;color:inherit;border-radius:2px}
    .entry .time-link {text-align:end;z-index:1}
    .time-link:focus-visible::after {content:attr(title);position:absolute;right:12px;top:34px;
      white-space:pre-line;text-align:start;max-width:calc(100% - 24px);font-size:12px;padding:6px 10px;
      border:1px solid var(--line);border-radius:9px;background:var(--surface);box-shadow:0 2px 8px #0f141924}
    .empty + .more {padding-top:0}
    @media(max-height:420px){.history {overflow:auto;overscroll-behavior:contain}.entries {flex:none;max-height:45dvh}}
  `;

  function edit(action, data) {
    return chrome.runtime.sendMessage({ type:'postHistory', action, ...data });
  }

  function avatarUrl(img) {
    const src = img?.src || '';
    return /^https:\/\/pbs\.twimg\.com\/(?:profile_images|sticky\/default_profile_images)\//.test(src) ? src.slice(0,512) : '';
  }

  function profileEntry(main, label, handle) {
    const header = label.closest('[data-testid="UserName"]');
    const display = header.innerText.split(/\n|@/)[0].trim();
    const avatar = main.querySelector('a[href="/' + handle + '/photo" i] img, [data-testid="UserAvatar-Container-' + handle + '" i] img:not(article img)');
    return { kind:'profile', id:'profile:' + handle.toLowerCase(), handle,
      name:(display || handle).slice(0,100), avatar:avatarUrl(avatar) };
  }

  // A conversation contains other posts and sometimes nested quotes. Only the
  // outer post whose own timestamp links to the current route counts as a visit.
  function extract(main, id) {
    for (const article of main.querySelectorAll('article[data-testid="tweet"]')) {
      const own = selector => Array.from(article.querySelectorAll(selector)).find(node => {
        if (node.closest('article') !== article || node.closest('[data-testid="quoteTweet"]')) return false;
        const nestedLink = node.closest('div[role="link"]');
        return !article.contains(nestedLink) || !nestedLink.querySelector('[data-testid="User-Name"]');
      });
      const time = own('time[datetime]');
      if (!time || !Number.isFinite(Date.parse(time.dateTime))) continue;
      const link = time.closest('a');
      // Edited posts link the timestamp to the revision history. Only accept
      // that suffix on the timestamp, never as a new visit to the history page.
      const match = (link || location).pathname.match(/^\/(\w{1,15})\/status\/(\d+)(?:\/(?:(history)|(?:photo|video)\/\d+))?\/?$/);
      if (!match || (link && link.origin !== location.origin) || match[2] !== id) continue;
      const header = own('[data-testid="User-Name"]');
      if (!header || header.querySelector('[data-testid="icon-lock"],[aria-label*="Protected"],[aria-label*="受保护"],[aria-label*="受保護"],[aria-label*="非公開"]')) continue;
      const handle = match[1];
      const author = header.querySelector('a[href="/' + handle + '" i]');
      // Some expanded posts display a plain timestamp. Verify both the
      // author and a post-specific action link before using the route ID.
      if (!link && (!author || !own('a[href^="/' + handle + '/status/' + id + '/" i]'))) continue;
      const name = author?.innerText.trim().split('\n')[0] ||
        header.innerText.split(/\n|@/)[0].trim() || handle;
      const avatar = own('[data-testid="Tweet-User-Avatar"] img, img[src*="pbs.twimg.com/profile_images/"]');
      const body = own('[data-testid="tweetText"]');
      const preview = body?.innerText.replace(/\s+/g, ' ').trim() || '';
      const media = own('[data-testid="videoPlayer"],video') ? 'video' : own('[data-testid="tweetPhoto"]') ? 'photo' : 'post';
      return { kind:'post', id, handle, name:name.slice(0,100), published:time.dateTime, avatar:avatarUrl(avatar),
        ...(match[3] && { edited:true }), preview:Array.from(preview).slice(0,160).join(''), media };
    }
  }

  let recorded;
  function record(main, profile) {
    const handle = profile?.textContent.trim().slice(1);
    const route = location.pathname.match(/^\/(?:\w{1,15}|i\/web)\/status\/(\d{1,22})(?:\/(photo|video)\/\d+)?\/?$/);
    const id = profile ? 'profile:' + handle.toLowerCase() : route?.[1];
    if (recorded === id) return;
    recorded = undefined;
    if (!id) return;
    const dialog = route?.[2] && document.querySelector('[role="dialog"]');
    const post = profile ? profileEntry(main, profile, handle) :
      (dialog && extract(dialog, id)) || (main && extract(main, id));
    if (!post) return;
    recorded = id;
    edit('visit', { post }).catch(() => {});
  }

  function create(panel, el, button, locale, renderMonth, closePicker) {
    const { host, content } = panel;
    const box = el('section', null, 'box history');
    const header = el('header');
    const heading = el('strong');
    const paused = el('span', null, 'note');
    const error = el('div', null, 'error danger');
    error.setAttribute('role', 'status');
    const list = el('div', null, 'entries');
    const filters = el('div', null, 'filters');
    filters.setAttribute('role', 'group');
    const summary = el('div', null, 'summary');
    const count = el('span');
    count.setAttribute('role', 'status');
    const calendar = el('div', null, 'history-calendar');
    const view = { locale, selected:null };
    const search = el('div', null, 'search');
    const input = el('input');
    input.autocomplete = 'off';
    input.spellcheck = false;
    input.maxLength = 256;
    input.setAttribute('role', 'searchbox');
    calendar.hidden = search.hidden = summary.hidden = true;
    box.append(header, search, filters, calendar, summary, error, list);
    content.append(el('style', styles), box);
    let limit = 10;
    let filter = 'all';
    let words = [];
    let state;
    let recent;
    let composing = false;
    const t = (name, n) => CalendarLanguage.text(locale, name, n);
    const focus = node => node.focus({ preventScroll:true });
    const monthOf = day => CalendarData.shift(day ? new Date(day + 'T12:00:00') : new Date(), 0);
    const label = (node, value) => {
      node.title = value;
      node.setAttribute('aria-label', value);
    };
    async function change(action, data) {
      try {
        if (await edit(action, data)) return;
      } catch {}
      error.textContent = t('saveFailed');
    }

    function icon(path, click, cls) {
      const node = button(null, click, 'tool ' + cls);
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      const shape = document.createElementNS(svg.namespaceURI, 'path');
      svg.setAttribute('viewBox', '0 0 24 24');
      svg.setAttribute('aria-hidden', 'true');
      shape.setAttribute('d', path);
      svg.append(shape);
      node.append(svg);
      return node;
    }

    const searchButton = icon('M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6', () => {
      search.hidden = !search.hidden;
      searchButton.setAttribute('aria-expanded', String(!search.hidden));
      if (search.hidden) clearQuery();
      else focus(input);
    }, 'toggle-search');
    const calendarButton = icon('M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2M3 10h18M8 3v4M16 3v4M8 15h2M14 15h2', () => {
      if (!calendar.hidden) return closeCalendar();
      view.month = monthOf(view.selected);
      calendar.hidden = false;
      calendarButton.setAttribute('aria-expanded', 'true');
      renderResults();
      calendar.scrollTop = 0;
    }, 'toggle-calendar');
    searchButton.setAttribute('aria-expanded', 'false');
    calendarButton.setAttribute('aria-expanded', 'false');
    const clearSearch = button('×', () => { clearQuery(); focus(input); }, 'clear-search');
    search.append(input, clearSearch);
    function applyQuery() {
      words = HistoryData.terms(input.value);
      clearSearch.hidden = !input.value;
      recent = null;
      resetPage();
    }
    function clearQuery() {
      input.value = '';
      applyQuery();
    }
    input.addEventListener('compositionstart', () => { composing = true; });
    input.addEventListener('compositionend', () => { composing = false; applyQuery(); });
    input.oninput = event => { if (!event.isComposing && !composing) applyQuery(); };
    input.onkeydown = event => {
      event.stopPropagation();
      if (event.key !== 'Escape' || composing || event.isComposing) return;
      if (!calendar.hidden) { closeCalendar(); return; }
      if (input.value) clearQuery();
      else { searchButton.click(); focus(searchButton); }
    };

    const options = el('div', null, 'options');
    const toggle = button('···', () => setOpen(options.hidden), 'actions');
    function setOpen(open) {
      options.hidden = !open;
      toggle.setAttribute('aria-expanded', String(open));
      if (open) focus(options.firstChild);
    }
    setOpen(false);
    const pause = button(null, () => {
      setOpen(false);
      change('pause', { paused:!state.paused });
    });
    const clear = button(null, () => {
      setOpen(false);
      if (window.confirm(t('confirmClear'))) change('clear');
    }, 'danger');
    options.append(pause, clear);
    header.append(heading, paused, searchButton, calendarButton, toggle, options);
    header.addEventListener('focusout', event => {
      if (!options.contains(event.relatedTarget) && event.relatedTarget !== toggle) setOpen(false);
    });
    box.onkeydown = event => {
      if (event.key !== 'Escape') return;
      if (!options.hidden) { setOpen(false); focus(toggle); }
      else if (!calendar.hidden) { closeCalendar(); focus(calendarButton); }
    };
    box.onpointerdown = event => {
      const picker = view.picker;
      if (picker && !picker.menu.contains(event.target) && !picker.trigger.contains(event.target)) closePicker(view);
    };
    for (const kind of ['all','profile','post']) {
      const tab = button(null, () => {
        if (filter === kind) return;
        filter = kind;
        recent = null;
        resetPage();
      });
      tab.dataset.kind = kind;
      filters.append(tab);
    }
    function resetPage() {
      limit = 10;
      list.scrollTop = 0;
      renderResults();
    }
    function closeCalendar() {
      if (calendar.hidden) return;
      closePicker(view);
      calendar.hidden = true;
      calendarButton.setAttribute('aria-expanded', 'false');
    }
    function choose(day) {
      if (!view.selected) recent = { limit, scroll:list.scrollTop };
      view.selected = day;
      closeCalendar();
      resetPage();
      focus(dateChip);
    }
    function clearDate() {
      view.selected = null;
      limit = recent?.limit || 10;
      closeCalendar();
      renderResults();
      list.scrollTop = recent?.scroll || 0;
      recent = null;
      focus(calendarButton);
    }
    const dateChip = button(null, clearDate, 'day-chip');
    summary.append(dateChip, count);
    const calendarNote = el('div', null, 'note');
    calendar.addEventListener('focusin', event => {
      if (event.target.matches('.date-cell')) calendarNote.textContent = event.target.title;
    });
    calendar.addEventListener('focusout', () => { calendarNote.textContent = t('retention'); });
    function drawCalendar(counts) {
      closePicker(view);
      calendar.replaceChildren();
      const today = key(new Date());
      const first = state.entries.reduce((min, e) => e.day < min ? e.day : min, today);
      const min = monthOf(first);
      if (view.month < min) view.month = min;
      renderMonth(calendar, view, min, month => {
        view.month = month;
        drawCalendar(counts);
        calendar.scrollTop = 0;
        focus(calendar.querySelector('.trigger'));
      }, (date, day) => {
        const n = counts.get(day) || 0;
        return { type:n && day <= today ? 'posts' : 'empty-day', label:t('results', n) };
      }, choose);
      calendarNote.textContent = t('retention');
      calendar.append(calendarNote);
    }

    function removeEntry(entry) {
      if (!view.selected) {
        const days = state.entries.filter(e => e.id === entry.id).length;
        if (days > 1 && !window.confirm(t('confirmRemove', days))) return;
      }
      change('delete', { id:entry.id, day:view.selected });
    }

    function highlight(node, value, field) {
      if (!words.length) {
        node.textContent = value;
        return;
      }
      const lower = value.toLowerCase();
      const ranges = [];
      for (const word of words) {
        if (word.startsWith('@') && field !== 'handle') continue;
        for (let i = lower.indexOf(word); i !== -1; i = lower.indexOf(word, i + word.length)) {
          ranges.push([i, i + word.length]);
        }
      }
      ranges.sort((a,b) => a[0] - b[0]);
      let cursor = field === 'preview' && ranges.length ? Math.max(0, ranges[0][0] - 5) : 0;
      if (cursor && /[\uDC00-\uDFFF]/.test(value[cursor])) cursor--;
      if (cursor) node.append('…');
      for (const [start, end] of ranges) {
        if (end <= cursor) continue;
        if (start > cursor) node.append(value.slice(cursor, start));
        node.append(el('mark', value.slice(Math.max(start, cursor), end)));
        cursor = end;
      }
      node.append(value.slice(cursor));
    }

    function row(post, date, clock, visitClock) {
      const isProfile = post.kind === 'profile';
      const item = el('div', null, isProfile ? 'entry profile' : 'entry');
      const profile = '/' + post.handle;
      const avatar = el('a', null, 'avatar');
      avatar.href = profile;
      avatar.tabIndex = -1;
      avatar.setAttribute('aria-label', post.name);
      const fallback = () => { avatar.textContent = Array.from(post.name)[0]; };
      if (post.avatar) {
        const img = el('img');
        img.alt = '';
        img.referrerPolicy = 'no-referrer';
        img.loading = 'lazy';
        img.onerror = fallback;
        img.src = post.avatar;
        avatar.append(img);
      } else fallback();
      const author = el('a', null, 'author');
      author.href = profile;
      const name = el('b');
      const handle = el('span');
      highlight(name, post.name);
      highlight(handle, '@' + post.handle, 'handle');
      author.append(name, handle);
      const preview = el('a', null, 'preview');
      if (isProfile) preview.textContent = t('visitedProfile');
      else if (post.preview) highlight(preview, post.preview, 'preview');
      else preview.textContent = t(post.media);
      preview.href = isProfile ? profile : profile + '/status/' + post.id;
      preview.target = '_blank';
      preview.rel = 'noopener noreferrer';
      const showVisit = isProfile || view.selected;
      const published = isProfile ? null : new Date(post.published);
      const visit = visitClock.format(HistoryData.localTime(post));
      const time = el('time', showVisit ? visit : date(published) + '\n' + clock.format(published));
      time.dateTime = (showVisit ? new Date(post.visited) : published).toISOString();
      const timeLink = preview.cloneNode(false);
      timeLink.className = 'time-link';
      label(timeLink, t('visitedAt') + ' ' + post.day + ' ' + visit +
        (published ? '\n' + t(post.edited ? 'editedAt' : 'publishedAt') + ' ' + published.toLocaleString(locale) : ''));
      timeLink.append(time);
      const remove = button('×', () => removeEntry(post), 'remove danger');
      label(remove, t(view.selected ? 'removeDay' : 'remove') + ' · @' + post.handle);
      item.append(avatar, author, timeLink, preview, remove);
      return item;
    }

    function renderResults() {
      if (!state) return;
      const { rows, counts } = HistoryData.select(state.entries, filter, words, view.selected);
      for (const tab of filters.children) tab.setAttribute('aria-pressed', String(tab.dataset.kind === filter));
      calendarButton.classList.toggle('active', Boolean(view.selected));
      if (!calendar.hidden) drawCalendar(counts);
      summary.hidden = !view.selected && !words.length;
      dateChip.hidden = !view.selected;
      if (view.selected) {
        const dayFormat = new Intl.DateTimeFormat(locale, {year:'numeric', month:'short', day:'numeric', weekday:'short'});
        const selectedDate = dayFormat.format(new Date(view.selected + 'T12:00:00'));
        dateChip.textContent = selectedDate + '  ×';
        label(dateChip, t('allDates') + ' · ' + selectedDate);
      }
      count.textContent = t('results', rows.length);
      const scroll = list.scrollTop;
      const now = new Date();
      const yesterday = new Date(now);
      yesterday.setDate(now.getDate() - 1);
      const short = new Intl.DateTimeFormat(locale, {month:'short',day:'numeric'});
      const long = new Intl.DateTimeFormat(locale, {year:'numeric',month:'numeric',day:'numeric'});
      const clock = new Intl.DateTimeFormat(locale, {hour:'2-digit', minute:'2-digit', hourCycle:'h23'});
      const visitClock = new Intl.DateTimeFormat(locale, {hour:'2-digit', minute:'2-digit', hourCycle:'h23',timeZone:'UTC'});
      const date = d => (d.getFullYear() === now.getFullYear() ? short : long).format(d);
      const items = document.createDocumentFragment();
      let last;
      for (const post of rows.slice(0, limit)) {
        const day = post.day;
        if (!view.selected && day !== last) {
          items.append(el('h3', day === key(now) ? t('today') : day === key(yesterday) ? t('yesterday') : date(new Date(day + 'T12:00:00'))));
          last = day;
        }
        items.append(row(post, date, clock, visitClock));
      }
      if (!rows.length) {
        items.append(el('p', t(words.length ? 'noMatches' : view.selected ? 'noDay_' + filter : 'empty_' + filter), 'empty'));
        if (view.selected) items.append(button(t(words.length ? 'searchAllDates' : 'allDates'), clearDate, 'more'));
      }
      if (rows.length > limit) {
        const title = t('more') + (summary.hidden ? '' : ' (' + limit + '/' + rows.length + ')');
        items.append(button(title, () => {
          const firstNew = limit;
          limit += 10;
          renderResults();
          focus(list.querySelectorAll('.entry .author')[firstNew]);
        }, 'more'));
      }
      list.replaceChildren(items);
      list.scrollTop = scroll;
    }

    function render() {
      host.lang = view.locale = locale;
      heading.textContent = t('history');
      paused.textContent = t('paused');
      paused.hidden = !state?.paused;
      label(searchButton, t('searchHistory'));
      label(calendarButton, t('visitCalendar'));
      label(clearSearch, t('clearSearch'));
      input.placeholder = t('searchPlaceholder');
      input.setAttribute('aria-label', t('searchHistory'));
      clearSearch.hidden = !input.value;
      toggle.setAttribute('aria-label', t('actions'));
      pause.textContent = t(state?.paused ? 'resume' : 'pause');
      clear.textContent = t('clear');
      clear.disabled = !state?.entries.length;
      filters.setAttribute('aria-label', t('history'));
      for (const tab of filters.children) tab.textContent = t('filter_' + tab.dataset.kind);
      for (const control of [searchButton, calendarButton, toggle, ...filters.children]) control.disabled = !state;
      renderResults();
    }

    function update(value) {
      const entries = (value?.entries || []).map(HistoryData.stamp);
      if (state?.entries.length && !entries.length && value?.cleared) {
        closeCalendar();
        search.hidden = true;
        searchButton.setAttribute('aria-expanded', 'false');
        input.value = '';
        words = [];
        filter = 'all';
        view.selected = recent = null;
        limit = 10;
      }
      state = { ...value, entries };
      error.textContent = '';
      render();
    }
    async function load() {
      error.textContent = t('loading');
      try {
        const result = await chrome.storage.local.get('postHistory');
        if (!state) update(result.postHistory);
      } catch {
        if (!state) error.replaceChildren(t('historyError'), button(t('retry'), load, 'link'));
      }
    }
    render();
    load();
    return { update, closeCalendar, refresh(language) { locale = language; render(); } };
  }
  return { create, record };
})();
