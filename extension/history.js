const PostHistory = (() => {
  const key = CalendarData.key;
  const styles = `
    .history {display:flex;flex-direction:column;padding:0;max-height:calc(100dvh - var(--top) - 28px);overflow:hidden;--muted:color-mix(in srgb,currentColor 68%,transparent)}
    .history header {position:relative;padding:12px 14px 8px 16px;flex-wrap:nowrap;gap:8px}
    .history:has(.actions[aria-expanded=true]) {min-height:155px}
    .history strong {font-size:20px;margin-right:auto;letter-spacing:-.35px}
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
      const match = (link || location).pathname.match(/^\/(\w{1,15})\/status\/(\d+)(?:\/(?:photo|video)\/\d+)?\/?$/);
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
        preview:Array.from(preview).slice(0,160).join(''), media };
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

  function create(panel, el, button, locale) {
    const { host, content } = panel;
    const box = el('section', null, 'box history');
    const header = el('header');
    const error = el('div', null, 'error danger');
    error.setAttribute('role', 'status');
    const list = el('div', null, 'entries');
    const filters = el('div', null, 'filters');
    filters.setAttribute('role','group');
    box.append(header, filters, error, list);
    content.append(el('style', styles), box);
    let limit = 10;
    let filter = 'all';
    let state;
    const t = name => CalendarLanguage.text(locale, name);
    async function change(action, data) {
      try {
        if (await edit(action, data)) return;
      } catch {}
      error.textContent = t('saveFailed');
    }

    function row(post, date, clock) {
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
      author.append(el('b', post.name), el('span', '@' + post.handle));
      const timestamp = new Date(isProfile ? post.visited : post.published);
      const time = el('time', (isProfile ? '' : date(timestamp) + '\n') + clock.format(timestamp));
      time.dateTime = timestamp.toISOString();
      time.title = timestamp.toLocaleString(locale);
      const preview = el('a', isProfile ? t('visitedProfile') : post.preview || t(post.media), 'preview');
      preview.href = isProfile ? profile : profile + '/status/' + post.id;
      preview.target = '_blank';
      preview.rel = 'noopener noreferrer';
      const remove = button('×', () => change('delete', { id:post.id }), 'remove danger');
      remove.title = t('remove');
      remove.setAttribute('aria-label', remove.title + ' · @' + post.handle);
      item.append(avatar, author, time, preview, remove);
      return item;
    }

    function render() {
      host.lang = locale;
      const { entries, paused } = state;
      const options = el('div', null, 'options');
      const toggle = button('···', () => setOpen(options.hidden), 'actions');
      toggle.setAttribute('aria-label', t('actions'));
      function setOpen(open) {
        options.hidden = !open;
        toggle.setAttribute('aria-expanded', String(open));
        if (open) options.firstChild.focus({preventScroll:true});
      }
      setOpen(false);
      const pause = button(t(paused ? 'resume' : 'pause'), () => change('pause', { paused:!paused }));
      const clear = button(t('clear'), () => {
        setOpen(false);
        if (window.confirm(t('confirmClear'))) change('clear');
      }, 'danger');
      clear.disabled = !entries.length;
      options.append(pause, clear);
      header.onfocusout = event => {
        if (!header.contains(event.relatedTarget)) setOpen(false);
      };
      header.onkeydown = event => {
        if (event.key === 'Escape') { setOpen(false); toggle.focus(); }
      };
      header.replaceChildren(el('strong', t('history')));
      if (paused) header.append(el('span', t('paused'), 'note'));
      header.append(toggle, options);
      filters.setAttribute('aria-label', t('history'));
      filters.replaceChildren(...['all','profile','post'].map(kind => {
        const tab = button(t('filter_' + kind), () => {
          if (filter === kind) return;
          filter = kind;
          limit = 10;
          list.scrollTop = 0;
          render();
          filters.querySelector('[aria-pressed=true]').focus({preventScroll:true});
        });
        tab.dataset.kind = kind;
        tab.setAttribute('aria-pressed', String(filter === kind));
        return tab;
      }));
      error.textContent = '';
      const scroll = list.scrollTop;
      const now = new Date();
      const yesterday = new Date(now);
      yesterday.setDate(now.getDate() - 1);
      const short = new Intl.DateTimeFormat(locale, {month:'short',day:'numeric'});
      const long = new Intl.DateTimeFormat(locale, {year:'numeric',month:'numeric',day:'numeric'});
      const clock = new Intl.DateTimeFormat(locale, {hour:'2-digit', minute:'2-digit', hourCycle:'h23'});
      const date = d => (d.getFullYear() === now.getFullYear() ? short : long).format(d);
      const rows = document.createDocumentFragment();
      let last;
      // Records written by 1.1.0 are all posts and have no kind field.
      const matches = filter === 'all' ? entries : entries.filter(entry => (entry.kind || 'post') === filter);
      for (const post of matches.slice(0, limit)) {
        const visit = new Date(post.visited);
        const day = key(visit);
        if (day !== last) {
          rows.append(el('h3', day === key(now) ? t('today') : day === key(yesterday) ? t('yesterday') : date(visit)));
          last = day;
        }
        rows.append(row(post, date, clock));
      }
      if (!matches.length) rows.append(el('p', t('empty_' + filter), 'empty'));
      if (matches.length > limit) rows.append(button(t('more'), () => { limit += 10; render(); }, 'more'));
      list.replaceChildren(rows);
      list.scrollTop = scroll;
    }

    function update(value) {
      state = value || { entries:[], paused:false };
      render();
    }
    chrome.storage.local.get('postHistory').then(result => {
      if (!state) update(result.postHistory);
    }).catch(() => { error.textContent = t('error'); });
    return { update, refresh(language) { locale = language; if (state) render(); } };
  }
  return { create, record };
})();
