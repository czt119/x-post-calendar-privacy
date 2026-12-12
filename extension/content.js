(() => {
  const { key, shift, range, group, status } = CalendarData;
  const styles = `
    :host {display:block;color:inherit;font:14px/1.5 system-ui,sans-serif;--blue:#087fc1;--muted:#647785;--line:#8797a440}
    * {box-sizing:border-box}
    .box {pointer-events:auto;background:var(--surface,#fff);border:1px solid var(--line);border-radius:18px;padding:17px;margin:14px 0}
    header,footer,.nav {display:flex;align-items:center;gap:6px;flex-wrap:wrap}
    header,footer {justify-content:space-between}
    strong {font-size:18px}
    .collapse {min-height:32px;font-size:12px;font-weight:600}
    button {font:inherit;color:inherit;cursor:pointer;background:transparent;border:0;border-radius:20px;padding:5px 8px}
    button:enabled:hover {background:#1599ed20}
    button:disabled {cursor:default;opacity:.4}
    .nav {margin:16px 0 10px;gap:2px;position:relative;font-variant-numeric:tabular-nums}
    .nav button {height:32px;display:inline-flex;align-items:center;justify-content:center;line-height:20px;padding:0 6px;font-weight:600;white-space:nowrap}
    .arrow {width:28px}
    .arrow::before,.trigger::after {content:"";width:6px;height:6px;border:solid currentColor;border-width:0 1.6px 1.6px 0;transform:rotate(-45deg)}
    .arrow:first-child::before {transform:rotate(135deg)}
    .trigger {gap:7px}
    .trigger::after {transform:translateY(-2px) rotate(45deg);width:5px;height:5px}
    .trigger[aria-expanded=true] {background:#1d9bf018;color:var(--blue)}
    .picker {position:absolute;top:calc(100% + 5px);left:0;right:0;z-index:2;background:var(--surface,#fff);padding:10px;border-radius:16px;border:1px solid var(--line);box-shadow:0 4px 18px #0f141924;display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
    .picker.years {grid-template-columns:repeat(2,1fr)}
    .picker button[aria-pressed=true] {background:#1d9bf0;color:white}
    .bottom {display:flex;align-items:flex-start;justify-content:space-between;flex-wrap:wrap;gap:4px;font-size:12px}
    .bottom button.feedback {margin-top:8px;min-height:32px;border:1px solid var(--line)}
    .feedback-info {margin-top:8px;padding:10px 12px;border-radius:12px;background:#1d9bf010;font-size:13px}
    .feedback-info div {margin-top:4px;font-size:12px;color:var(--muted)}
    .language {position:relative;display:grid;grid-template-columns:auto auto;width:fit-content;align-items:center;gap:6px;margin-top:8px;color:var(--muted);font-size:12px}
    .language .trigger {display:inline-flex;align-items:center;min-height:32px;border:1px solid var(--line);padding:4px 10px}
    .language-picker {width:max-content;min-width:100%;grid-template-columns:1fr}
    .language-picker,.post-picker {position:relative;inset:auto;overflow-y:auto;overscroll-behavior:contain;box-sizing:border-box;box-shadow:0 2px 8px #0f141912}
    .language-picker {grid-column:1/-1;min-width:0;width:100%}
    .post-choice {position:relative;margin:9px 0 4px;font-size:13px}
    .post-choice button {display:flex;align-items:center;width:100%;min-width:0;gap:9px;padding:9px 10px;border-radius:11px;text-align:start}
    .post-choice .trigger {border:1px solid var(--line);padding-right:14px}
    .post-choice .trigger::after {flex:none;color:var(--blue)}
    .post-choice time {font-variant-numeric:tabular-nums;color:var(--blue);flex:none;font-weight:600}
    .post-choice span {flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .post-picker {margin-top:5px;grid-template-columns:minmax(0,1fr);padding:5px;gap:2px}
    .post-picker button[aria-pressed=true] {background:#1d9bf01c;color:var(--blue)}
    .post-picker span {white-space:normal;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
    .language-picker button {text-align:start;padding-inline:12px}
    .link,a {color:var(--blue);text-decoration:none;font-weight:600}
    button.link {color:#1d9bf0}
    .grid {display:grid;grid-template-columns:repeat(7,1fr);text-align:center;gap:4px 0}
    .weekday,footer,time,.note {color:var(--muted);font-size:12px}
    .weekday {padding:6px 0}
    .grid .date-cell {display:grid;justify-items:center;align-content:center;gap:2px;width:34px;height:34px;justify-self:center;padding:0;line-height:18px;font-variant-numeric:tabular-nums}
    .grid .posts {font-weight:650;color:inherit;border-radius:50%}
    .grid .posts:enabled:hover {background:#1599ed20}
    .date-dot {width:4px;height:4px;background:transparent;border-radius:50%}
    .posts .date-dot {background:var(--blue)}
    .grid button.selected,.grid button.selected:enabled:hover {color:white;background:#1d9bf0}
    .posts.selected .date-dot {background:white}
    .grid .today {color:var(--blue);font-weight:700}
    .grid .unknown {background:#8797a420;opacity:.65}
    .grid .selected {opacity:1;border-radius:50%}
    footer {margin-top:14px;padding-top:11px;border-top:1px solid var(--line)}
    .jump-notice:not(:empty) {margin:8px 0 0;color:var(--muted);font-size:12px}
    @media(prefers-color-scheme:dark){:host{--muted:#96a5b4;--blue:#249ee5}}
  `;
  const { options, preferenceKey, resolve, text } = CalendarLanguage;
  let preference;
  let languageReady = false;
  const browserLanguage = chrome.i18n?.getUILanguage() || navigator.language;
  let current;
  let home;

  function language() {
    return resolve(preference, document.documentElement.lang, browserLanguage);
  }

  function el(tag, text, className) {
    const node = document.createElement(tag);
    if (text != null) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function button(text, click, className) {
    const node = el('button', text, className);
    node.type = 'button';
    node.onclick = click;
    return node;
  }

  function panel(id, mode = 'open') {
    const host = el('div');
    host.id = id;
    const shadow = host.attachShadow({ mode });
    const content = el('div');
    shadow.append(el('style', styles), content);
    return { host, content };
  }

  function closePicker(s, focus = false) {
    if (!s?.picker) return;
    const { menu, trigger } = s.picker;
    menu.remove();
    trigger.setAttribute('aria-expanded', 'false');
    s.picker = null;
    if (focus) trigger.focus();
  }

  function openPicker(s, trigger, menu) {
    trigger.after(menu);
    trigger.setAttribute('aria-expanded', 'true');
    s.picker = { menu, trigger };
    menu.onkeydown = event => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        closePicker(s, true);
      }
    };
    const selected = menu.querySelector('[aria-pressed=true]');
    if (menu.matches('.language-picker,.post-picker')) {
      const space = innerHeight - menu.getBoundingClientRect().top - 10;
      menu.style.maxHeight = Math.max(90, Math.min(260, space)) + 'px';
      menu.scrollTop = selected.offsetTop - (menu.clientHeight - selected.offsetHeight) / 2;
    }
    selected.focus({preventScroll:true});
  }

  function selector(s, kind, values, value, change, available = values) {
    const year = kind === 'year';
    const format = new Intl.DateTimeFormat(s.locale, year ? { year:'numeric' } : { month:'short' });
    const formatValue = n => format.format(year ? new Date(n, 0, 1) : new Date(2020, n - 1, 1));
    const trigger = button(formatValue(value), () => {
      const open = s.picker?.trigger === trigger;
      closePicker(s);
      if (open) return;
      const menu = el('div', null, year ? 'picker years' : 'picker');
      menu.setAttribute('role', 'group');
      menu.setAttribute('aria-label', text(s.locale, year ? 'chooseYear' : 'chooseMonth'));
      for (const n of values) {
        const item = button(formatValue(n), () => {
          closePicker(s, true);
          if (n !== value) change(n);
        });
        item.setAttribute('aria-pressed', String(n === value));
        item.disabled = !available.includes(n);
        menu.append(item);
      }
      openPicker(s, trigger, menu);
    }, 'trigger');
    trigger.setAttribute('aria-expanded', 'false');
    return trigger;
  }

  function languagePicker(s) {
    const t = name => text(s.locale, name);
    const selected = Object.hasOwn(options, preference) ? preference : '';
    const labels = { '':t('auto'), ...options };
    const row = el('div', null, 'language');
    const trigger = button(labels[selected], () => {
      const open = s.picker?.trigger === trigger;
      closePicker(s);
      if (open) return;
      const menu = el('div', null, 'picker language-picker');
      menu.setAttribute('role', 'group');
      menu.setAttribute('aria-label', t('language'));
      for (const [value, label] of Object.entries(labels)) {
        const item = button(label, async () => {
          closePicker(s, true);
          if (value === selected) return;
          try {
            await chrome.storage.local.set({ [preferenceKey]:value });
          } catch {
            trigger.textContent = t('saveFailed');
          }
        });
        item.setAttribute('aria-pressed', String(value === selected));
        if (value) item.lang = value;
        menu.append(item);
      }
      openPicker(s, trigger, menu);
    }, 'trigger');
    trigger.setAttribute('aria-expanded', 'false');
    trigger.setAttribute('aria-label', t('language') + ' · ' + labels[selected]);
    row.append(el('span', t('language')), trigger);
    return row;
  }

  document.addEventListener('pointerdown', event => {
    if (home && !event.composedPath().includes(home.panel.host)) home.history.closeCalendar();
    const picker = current?.picker;
    if (picker && !event.composedPath().includes(picker.menu) && !event.composedPath().includes(picker.trigger)) closePicker(current);
  }, true);

  function renderMonth(body, s, min, change, describe, choose) {
    const t = name => text(s.locale, name);
    const now = new Date();
    const max = shift(now, 0);
    const year = s.month.getFullYear();
    const month = s.month.getMonth();
    const nav = el('div', null, 'nav');
    const prev = button('', () => change(shift(s.month, -1)), 'arrow');
    const next = button('', () => change(shift(s.month, 1)), 'arrow');
    prev.setAttribute('aria-label', t('prev'));
    next.setAttribute('aria-label', t('next'));
    prev.disabled = s.month <= min;
    next.disabled = s.month >= max;
    const months = Array.from({length:12}, (_, i) => i + 1);
    const availableMonths = months.filter(n => {
      const date = new Date(year, n - 1, 1);
      return date >= min && date <= max;
    });
    const years = Array.from({ length:max.getFullYear() - min.getFullYear() + 1 }, (_, i) => min.getFullYear() + i);
    nav.append(prev, selector(s, 'year', years, year, y => {
      const date = new Date(y, month, 1);
      change(date < min ? min : date > max ? max : date);
    }), selector(s, 'month', months, month + 1, m => change(new Date(year, m - 1, 1)), availableMonths), next);
    const reset = button(t('thisMonth'), () => change(max), 'link');
    reset.style.marginLeft = 'auto';
    nav.append(reset);
    body.append(nav);
    const grid = el('div', null, 'grid');
    const weekday = new Intl.DateTimeFormat(s.locale, { weekday:'short' });
    const dateLabel = new Intl.DateTimeFormat(s.locale, { dateStyle:'long' });
    for (let n = 1; n <= 7; n++) grid.append(el('span', weekday.format(new Date(2024, 0, n)), 'weekday'));
    for (let i = 0; i < (s.month.getDay() + 6) % 7; i++) grid.append(el('i'));
    const last = new Date(year, month + 1, 0).getDate();
    for (let n = 1; n <= last; n++) {
      const date = new Date(year, month, n);
      const day = key(date);
      const { type, label } = describe(date, day);
      const cell = button(null, () => choose(day));
      cell.dataset.day = day;
      cell.classList.add('date-cell', type);
      const dot = el('span', null, 'date-dot');
      dot.setAttribute('aria-hidden', 'true');
      cell.append(el('span', n, 'date-number'), dot);
      cell.title = dateLabel.format(date) + ' · ' + label;
      cell.setAttribute('aria-label', cell.title);
      cell.disabled = type !== 'posts';
      if (!cell.disabled) cell.setAttribute('aria-pressed', String(day === s.selected));
      cell.classList.toggle('today', day === key(now));
      cell.classList.toggle('selected', day === s.selected);
      grid.append(cell);
    }
    body.append(grid);
  }

  function draw(s) {
    const active = s.panel.host.shadowRoot.activeElement;
    const languageFocused = active?.matches('.language > .trigger');
    const collapseFocused = active?.matches('.collapse');
    closePicker(s);
    const t = (name, count) => text(s.locale, name, count);
    s.panel.host.lang = s.locale;
    const box = el('div', null, 'box');
    const head = el('header');
    head.append(el('strong', t('title')));
    const collapse = button(t(s.collapsed ? 'expand' : 'collapse'), () => {
      s.collapsed = !s.collapsed;
      draw(s);
    }, 'collapse link');
    collapse.setAttribute('aria-expanded', String(!s.collapsed));
    collapse.setAttribute('aria-controls', 'xpc-calendar-body');
    head.append(collapse);
    box.append(head);
    const body = el('div');
    body.id = 'xpc-calendar-body';
    body.hidden = Boolean(s.collapsed);
    box.append(body);
    renderMonth(body, s, shift(new Date(), -12), month => query(s, month), date => {
      const type = status(date, s.interval, s.days, s.state);
      return { type, label:t(type) };
    }, day => jumpToDay(s, day));
    const foot = el('footer');
    foot.setAttribute('role', 'status');
    if (s.state === 'error') {
      foot.append(t('error'), button(t('retry'), () => query(s, s.month), 'link'));
    } else if (s.state === 'loading') {
      foot.append(t('loading'));
    } else {
      let count = 0;
      for (const posts of s.days.values()) count += posts.length;
      foot.append(el('span', CalendarLanguage.stats(s.locale, count, s.days.size)));
      if (s.paused) foot.append(el('span', t('paused')));
    }
    const toggle = button(t(s.paused ? 'resume' : 'pause'), async () => {
      toggle.disabled = true;
      try {
        await LocalHistory.setEnabled(s.handle, s.paused);
      } catch {
        toggle.textContent = t('saveFailed');
        toggle.disabled = false;
      }
    }, 'link');
    foot.append(toggle);
    body.append(foot);
    const notice = el('div', s.jumpMissing ? t('jumpMissing') : '', 'jump-notice');
    notice.setAttribute('role', 'status');
    s.jumpNotice = notice;
    body.append(notice);
    s.targets = el('div');
    body.append(s.targets);
    renderTargets(s);
    const languages = languagePicker(s);
    const bottom = el('div', null, 'bottom');
    const info = el('div', null, 'feedback-info');
    info.id = 'feedback-info';
    info.hidden = !s.feedbackOpen;
    const toggleFeedback = button(t('feedback'), () => {
      s.feedbackOpen = !s.feedbackOpen;
      info.hidden = !s.feedbackOpen;
      toggleFeedback.setAttribute('aria-expanded', String(s.feedbackOpen));
    }, 'feedback link');
    toggleFeedback.setAttribute('aria-expanded', String(!info.hidden));
    toggleFeedback.setAttribute('aria-controls', info.id);
    const feedback = el('a', '@Timbaku8hy ↗');
    feedback.href = 'https://x.com/Timbaku8hy';
    feedback.target = '_blank';
    feedback.rel = 'noopener noreferrer';
    info.append(feedback, el('div', t('feedbackHint')));
    bottom.append(languages, toggleFeedback);
    body.append(bottom, info);
    s.panel.content.replaceChildren(box);
    if (languageFocused) languages.querySelector('.trigger').focus({preventScroll:true});
    if (collapseFocused) collapse.focus({preventScroll:true});
  }

  function hide(node, saved) {
    if (!saved.has(node)) saved.set(node, [node.style.display, node.style.getPropertyPriority('display')]);
    node.style.setProperty('display', 'none', 'important');
  }

  function restore(saved) {
    for (const [node, [value, priority]] of saved) node.style.setProperty('display', value, priority);
    saved.clear();
  }

  function sidebarCard(node, side, search) {
    let card = node.closest('section,aside') || node;
    if (card === side || !side.contains(card) || card.contains(search)) card = node;
    // X puts the rounded border and minimum height on a wrapper outside the list.
    for (let parent = card; parent && parent !== side; parent = parent.parentElement) {
      if (parent.contains(search) || parent.querySelector('footer,nav')) break;
      const style = getComputedStyle(parent);
      if (parseFloat(style.borderRadius) && parseFloat(style.borderTopWidth)) return parent;
    }
    return card;
  }

  function positionPanel(s) {
    if (!s.search?.isConnected) return;
    const search = s.search.getBoundingClientRect();
    const { host, content } = s.panel;
    if (s.history) {
      // Keep history outside the scrolling/clipped sidebar. A timeline change
      // can resize that wrapper independently of the fixed search bar.
      // A sticky ancestor can span the whole sidebar. Only use the search
      // bar itself and its bottom padding to determine the vertical offset.
      const padding = s.anchor === s.search ? 0 : parseFloat(getComputedStyle(s.anchor).paddingBottom) || 0;
      const top = Math.max(0, Math.ceil(search.bottom + padding));
      host.style.display = search.width && search.height ? 'flow-root' : 'none';
      host.style.left = search.left + 'px';
      host.style.width = search.width + 'px';
      host.style.setProperty('--top', top + 'px');
      return;
    }
    const bottom = Math.max(search.bottom, s.anchor.getBoundingClientRect().bottom);
    // A fixed search bar takes no space in the normal document flow.
    const top = Math.max(0, Math.ceil(bottom));
    if (host.style.top !== top + 'px') host.style.top = top + 'px';
    // Sticky positioning stops at the end of X's short sidebar wrapper.
    const offset = Math.max(0, top - host.getBoundingClientRect().top);
    content.style.translate = offset ? '0 ' + offset + 'px' : '';
  }

  let activeJump;
  function cancelJump() { activeJump = null; }
  for (const event of ['wheel', 'touchstart', 'pointerdown', 'keydown']) {
    window.addEventListener(event, cancelJump, {capture:true, passive:true});
  }

  function renderTargets(s) {
    s.targets.replaceChildren();
    const posts = s.days.get(s.targetDay);
    const post = posts?.find(item => item.id === s.targetId);
    if (!post) return;
    if (posts.length > 1) {
      const row = el('div', null, 'post-choice');
      const entry = (item, click, cls) => {
        const node = button(null, click, cls);
        const preview = item.text || item.id;
        node.title = preview;
        node.append(el('time', new Date(item.created_at).toLocaleTimeString(s.locale, {hourCycle:'h23'})), el('span', preview));
        return node;
      };
      const trigger = entry(post, () => {
        const open = s.picker?.trigger === trigger;
        closePicker(s);
        if (open) return;
        const menu = el('div', null, 'picker post-picker');
        menu.setAttribute('role', 'group');
        menu.setAttribute('aria-label', s.targetDay);
        for (const item of posts) {
          const choice = entry(item, () => {
            closePicker(s);
            jumpToDay(s, s.targetDay, item.id);
            s.targets.querySelector('.trigger')?.focus({preventScroll:true});
          });
          choice.setAttribute('aria-pressed', String(item.id === post.id));
          menu.append(choice);
        }
        openPicker(s, trigger, menu);
      }, 'trigger');
      trigger.setAttribute('aria-expanded', 'false');
      row.append(trigger);
      s.targets.append(row);
    }
    if (s.jumpMissing) {
      const link = el('a', text(s.locale, 'openPost') + ' ↗', 'link');
      link.href = '/' + s.handle + '/status/' + post.id;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      s.targets.append(link);
    }
  }

  async function jumpToDay(s, day, id) {
    const posts = s.days.get(day);
    const post = id ? posts.find(item => item.id === id) : posts[0];
    if (!post) return;
    const token = activeJump = {};
    holdReading(s);
    try {
      await locatePost(s, day, post, token);
    } finally {
      if (activeJump === token) {
        activeJump = null;
        holdReading(s);
      }
    }
  }

  async function locatePost(s, day, post, token) {
    const request = s.request;
    s.targetDay = day;
    s.targetId = post.id;
    s.jumpMissing = false;
    s.jumpNotice.textContent = '';
    renderTargets(s);
    if (alignPost(s, day, post)) return;
    // A saved offset is only a hint. Confirm the status ID after X mounts the row.
    const y = s.records?.get(post.id)?.anchorY;
    const originalY = window.scrollY;
    if (Number.isFinite(y)) {
      window.scrollTo({top:Math.max(0, y - 72), behavior:'instant'});
      for (let i = 0; i < 20; i++) {
        await new Promise(resolve => setTimeout(resolve, 75));
        if (current !== s || request !== s.request || activeJump !== token) return;
        if (alignPost(s, day, post)) return;
      }
    }
    if (Number.isFinite(y)) window.scrollTo({top:originalY, behavior:'instant'});
    try {
      if (await chrome.runtime.sendMessage({type:'openPost', handle:s.handle, id:post.id})) return;
    } catch {
      // Keep the manual link if the extension worker is unavailable.
    }
    if (current !== s || request !== s.request || activeJump !== token) return;
    s.jumpMissing = true;
    s.jumpNotice.textContent = text(s.locale, 'jumpMissing');
    renderTargets(s);
  }

  function alignPost(s, day, post) {
    const articles = s.main.querySelectorAll('article[data-testid="tweet"]');
    const path = '/' + s.handle + '/status/' + post.id;
    for (const article of articles) {
      const candidate = article.querySelector('a[href*="/status/"] time[datetime]')?.closest('a');
      if (candidate?.origin !== location.origin || candidate.pathname.toLowerCase() !== path ||
          !article.getClientRects().length) continue;
      s.jumpMissing = false;
      s.jumpNotice.textContent = '';
      selectDay(s, day);
      const margin = article.style.getPropertyValue('scroll-margin-top');
      const priority = article.style.getPropertyPriority('scroll-margin-top');
      article.style.setProperty('scroll-margin-top', '72px', 'important');
      article.scrollIntoView({ block:'start', behavior:'instant' });
      article.style.setProperty('scroll-margin-top', margin, priority);
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        article.animate([{backgroundColor:'rgba(29,155,240,.18)'}, {backgroundColor:'transparent'}], 1100);
      }
      return true;
    }
    return false;
  }

  function selectDay(s, day) {
    s.selected = day;
    const previous = s.panel.content.querySelector('.date-cell.selected');
    if (previous) {
      previous.classList.remove('selected');
      if (!previous.disabled) previous.setAttribute('aria-pressed', 'false');
    }
    const cell = s.panel.content.querySelector(`[data-day="${day}"]`);
    cell.classList.add('selected');
    if (!cell.disabled) cell.setAttribute('aria-pressed', 'true');
  }

  function holdReading(s) {
    clearTimeout(s.readTimer);
    s.pendingDay = null;
    s.holdY = window.scrollY;
  }

  function followReading(s, date) {
    if (activeJump || s.holdY !== undefined || s.picker) return;
    const day = date && key(date);
    if (day === s.pendingDay) return;
    clearTimeout(s.readTimer);
    s.pendingDay = day;
    if (!date || day === s.selected) return;
    // Only switch after the same day has stayed near the reading line briefly.
    s.readTimer = setTimeout(() => {
      s.pendingDay = null;
      if (current !== s || s.picker || document.hidden || s.state !== 'partial') return;
      s.targetDay = null;
      s.targetId = null;
      s.jumpMissing = false;
      const month = shift(date, 0);
      if (+month !== +s.month) {
        s.month = month;
        s.selected = day;
        updateLocalDays(s);
      } else {
        selectDay(s, day);
        s.jumpNotice.textContent = '';
        renderTargets(s);
      }
    }, 100);
  }

  function updateLocalDays(s) {
    s.interval = range(s.month);
    s.days = group(s.records.values(), s.handle, s.interval);
    draw(s);
  }

  async function recordVisible(s) {
    if (document.hidden || s.state !== 'partial') return;
    try {
      const { posts, readingDate } = LocalHistory.visible(s);
      followReading(s, readingDate);
      if (await LocalHistory.collect(s, posts) && current === s && s.state === 'partial') {
        updateLocalDays(s);
      }
    } catch {
      if (current !== s || s.state !== 'partial') return;
      s.state = 'error';
      draw(s);
    }
  }

  async function query(s, month) {
    if (s.month) holdReading(s);
    s.selected = null;
    s.targetDay = null;
    s.jumpMissing = false;
    const request = ++s.request;
    s.month = month;
    s.interval = range(month);
    s.state = 'loading';
    s.days = new Map();
    draw(s);
    try {
      const enabled = await LocalHistory.enabled(s.handle);
      if (current !== s || request !== s.request) return;
      s.paused = !enabled;
      const records = await LocalHistory.read(s.handle);
      if (current !== s || request !== s.request) return;
      s.records = records;
      s.state = 'partial';
      updateLocalDays(s);
      recordVisible(s);
    } catch {
      if (current !== s || request !== s.request) return;
      s.state = 'error';
    }
    draw(s);
  }

  const searchSelector = '[data-testid="sidebarColumn"] :is([role="search"],[data-testid="SearchBox_Search_Input"])';
  const popupSelector = '[role="listbox"],[id^="typeaheadDropdown-"],[data-testid="typeaheadDropdown"]';
  const searchUI = '[role="search"],[data-testid="SearchBox_Search_Input"],' + popupSelector;

  function searchPopupOpen(side, search) {
    const field = search.querySelector('[role="combobox"],input') || search;
    const popups = new Set(side.querySelectorAll(popupSelector));
    // X can render suggestions outside the sidebar and link them to the input.
    for (const attr of ['aria-controls', 'aria-owns']) {
      const ids = field.getAttribute(attr);
      if (ids) for (const id of ids.split(/\s+/)) {
        const popup = document.getElementById(id);
        if (popup) popups.add(popup);
      }
    }
    for (const popup of popups) {
      if (popup.getAttribute('aria-hidden') === 'true' || !popup.checkVisibility({visibilityProperty:true})) continue;
      const rect = popup.getBoundingClientRect();
      if (rect.width && rect.height && rect.top < innerHeight && rect.bottom > 0) return true;
    }
    return false;
  }

  function mount(s, search = document.querySelector(searchSelector)) {
    if (search) {
      const side = search.closest('[data-testid="sidebarColumn"]');
      let anchor = search.closest('form,[role="search"]') || search;
      // Place the panel outside the fixed-height sticky search wrapper.
      for (let parent = anchor.parentElement; parent && parent !== side; parent = parent.parentElement) {
        if (parent.querySelector('section,aside,[data-testid="trend"],[data-testid="UserCell"]')) break;
        if (['sticky','fixed'].includes(getComputedStyle(parent).position)) anchor = parent;
      }
      const host = s.panel.host;
      if (s.history) {
        if (host.parentElement !== document.body) document.body.append(host);
      } else if (anchor.nextElementSibling !== host) anchor.after(host);
      if (s.anchor !== anchor || s.search !== search) {
        restore(s.hiddenSide);
        s.anchor = anchor;
        s.search = search;
        host.style.cssText = s.history
          ? 'position:fixed;top:var(--top);z-index:1;pointer-events:none;display:flow-root;'
          : 'position:sticky;z-index:2;pointer-events:none;display:flow-root;flex-shrink:0;width:100%;';
        s.panel.content.style.display = 'flow-root';
        s.resize.disconnect();
        s.resize.observe(search);
        s.resize.observe(anchor);
        s.resize.observe(host);
        s.resize.observe(s.history ? side : host.parentElement);
        if (s.history) {
          s.searchChanges.disconnect();
          s.searchChanges.observe(side, { subtree:true, attributes:true,
            attributeFilter:['aria-expanded','aria-controls','aria-owns','aria-hidden','hidden','style','class'] });
        }
      }
      const surface = getComputedStyle(document.body).backgroundColor;
      const background = surface === 'rgba(0, 0, 0, 0)' ? 'Canvas' : surface;
      if (host.style.getPropertyValue('--surface') !== background) host.style.setProperty('--surface', background);
      if (s.history) {
        host.style.color = getComputedStyle(side).color;
        for (const node of s.hiddenSide.keys()) {
          if (!side.contains(node) || node.contains(search) || node.matches(searchUI) || node.querySelector(searchUI)) {
            const [display, priority] = s.hiddenSide.get(node);
            node.style.setProperty('display', display, priority);
            s.hiddenSide.delete(node);
          }
        }
        // Keep the search path (including autocomplete) and suppress whole
        // sibling blocks, even when X changes the cards or their ordering.
        for (let branch = anchor; branch !== side; branch = branch.parentElement) {
          for (const node of branch.parentElement.children) {
            if (node === branch || node.matches(searchUI) || node.querySelector(searchUI)) continue;
            if (node.style.display !== 'none') hide(node, s.hiddenSide);
          }
        }
        // The fixed history panel sits above X's stacking context. Keep its
        // scroll position and filters, but yield painting and hits to search.
        host.style.visibility = searchPopupOpen(side, search) ? 'hidden' : '';
        positionPanel(s);
        return;
      }
      const modules = side.querySelectorAll('[data-testid="trend"],[data-testid="UserCell"],a[href^="/i/connect_people"],a[href="/explore/tabs/for-you"]');
      for (const node of modules) {
        if (node.closest('[role="search"],[role="listbox"]')) continue;
        const block = sidebarCard(node, side, search);
        if (!block.contains(search) && !block.contains(host)) hide(block, s.hiddenSide);
      }
      positionPanel(s);
    }
  }

  function syncHistory() {
    const active = /^\/home\/?$/.test(location.pathname);
    if (home && !active) {
      home.resize.disconnect();
      home.searchChanges.disconnect();
      home.panel.host.remove();
      restore(home.hiddenSide);
      clearTimeout(home.midnight);
      home = null;
    }
    if (!active) return;
    const search = Array.from(document.querySelectorAll(searchSelector)).find(node => {
      const rect = node.getBoundingClientRect();
      return rect.width && rect.height && rect.right > 0 && rect.left < innerWidth &&
        node.checkVisibility({visibilityProperty:true, opacityProperty:true});
    });
    if (!search) {
      if (home) {
        home.panel.host.style.display = 'none';
        home.searchChanges.disconnect();
        home.search = null;
        if (home.hiddenSide.size) schedule();
        restore(home.hiddenSide);
      }
      return;
    }
    if (!home) {
      const view = panel('xpc-history', 'closed');
      home = { panel:view, locale:language(), hiddenSide:new Map(), resize:new ResizeObserver(schedule),
        searchChanges:new MutationObserver(schedule) };
      home.history = PostHistory.create(view, el, button, home.locale, renderMonth, closePicker);
      function nextDay() {
        const tomorrow = new Date();
        tomorrow.setHours(24, 0, 0, 0);
        home.midnight = setTimeout(() => { home.history.refresh(home.locale); nextDay(); }, tomorrow - Date.now());
      }
      nextDay();
    }
    if (home.locale !== language()) {
      home.locale = language();
      home.history.refresh(home.locale);
    }
    mount(home, search);
  }

  function sync() {
    if (!languageReady) return;
    const main = document.querySelector('[data-testid="primaryColumn"]');
    const name = main?.querySelector('[data-testid="UserName"]');
    const handle = location.pathname.match(/^\/([A-Za-z0-9_]{1,15})\/?$/)?.[1].toLowerCase();
    const match = handle && name && Array.from(name.querySelectorAll('span')).find(
      span => span.textContent.trim().toLowerCase() === '@' + handle);
    const valid = match && !name.querySelector('[data-testid="icon-lock"],[aria-label*="Protected"],[aria-label*="受保护"],[aria-label*="受保護"],[aria-label*="非公開"]');
    if (current && (!valid || current.handle !== handle || current.main !== main)) {
      cancelJump();
      clearTimeout(current.readTimer);
      current.resize.disconnect();
      current.panel.host.remove();
      restore(current.hiddenSide);
      current = null;
    }
    PostHistory.record(main, valid ? match : null);
    syncHistory();
    if (!valid) return;
    if (!current) {
      current = { handle, main, locale:language(), panel:panel('xpc-calendar'),
        hiddenSide:new Map(), request:0, resize:new ResizeObserver(updatePosition) };
      query(current, shift(new Date(), 0));
    }
    const locale = language();
    if (current.locale !== locale) {
      current.locale = locale;
      draw(current);
    }
    mount(current);
    recordVisible(current);
  }

  let scheduled = false;
  function updatePosition() {
    if (current) positionPanel(current);
    if (home) positionPanel(home);
  }
  window.addEventListener('resize', updatePosition);
  window.addEventListener('resize', () => {
    if (/^\/home\/?$/.test(location.pathname)) schedule();
  });
  window.addEventListener('scroll', updatePosition, { passive:true });
  window.addEventListener('scroll', () => {
    if (!current) return;
    if (window.scrollY !== current.holdY) current.holdY = undefined;
    schedule();
  }, { passive:true });
  document.addEventListener('visibilitychange', schedule);
  chrome.storage.onChanged?.addListener((changes, area) => {
    if (area === 'local' && home && changes.postHistory) home.history.update(changes.postHistory.newValue);
    if (area === 'local' && changes[preferenceKey]) {
      preference = changes[preferenceKey].newValue;
      if (current && current.locale === language()) draw(current);
      schedule();
    }
    if (area === 'local' && current && changes[LocalHistory.modeKey(current.handle)]) {
      query(current, current.month);
    }
  });
  function schedule() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      sync();
    });
  }
  new MutationObserver(schedule).observe(document.body, { childList:true, subtree:true });
  new MutationObserver(schedule).observe(document.body, { attributes:true, attributeFilter:['style','class'] });
  new MutationObserver(schedule).observe(document.documentElement, { attributes:true, attributeFilter:['lang'] });
  chrome.runtime.onMessage.addListener(message => {
    if (message.type === 'navigate') schedule();
  });
  window.addEventListener('popstate', schedule);
  window.addEventListener('pageshow', schedule);
  chrome.storage.local.get(preferenceKey).then(result => {
    preference = result[preferenceKey];
  }).catch(() => {}).finally(() => {
    languageReady = true;
    sync();
  });
})();
