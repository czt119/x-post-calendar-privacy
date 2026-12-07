const assert = require('node:assert/strict');

module.exports = async function checkHistory(ctx, page, cdp) {
  const worker = ctx.serviceWorkers()[0];
  const read = () => worker.evaluate(async () => (await chrome.storage.local.get('postHistory')).postHistory);
  const ids = async () => (await read())?.entries.map(row => row.id) || [];
  async function until(fn) {
    for (let i = 0; i < 80; i++) {
      if (await fn()) return;
      await page.waitForTimeout(50);
    }
    throw Error('Timed out: ' + fn);
  }
  const article = (id, body) => `<article data-testid="tweet">
    <div data-testid="User-Name"><a href="/alice">爱丽丝</a><a href="/alice">@alice</a></div>
    ${body}<a href="/alice/status/${id}"><time datetime="2023-10-01T12:30:00Z">Oct 1</time></a></article>`;
  const feed = article(11, '<div data-testid="tweetText">准备开始做视频了<br>今天终于剪完了第一期，明天发出来。</div>') +
    article(12, '<div data-testid="replyingTo">Reply</div><div data-testid="videoPlayer"></div>').replaceAll('alice','morning').replace('爱丽丝','清晨').replace('2023-10-01','2025-02-11') +
    article(13, '<div data-testid="quoteTweet"><div data-testid="tweetText">引用文字</div></div><div data-testid="tweetPhoto"></div>').replaceAll('alice','forest').replace('爱丽丝','林间').replace('2023-10-01','2025-07-18');
  async function go(path, html = feed) {
    await page.evaluate(([path, feed]) => {
      history.pushState({}, '', path);
      document.querySelector('main').innerHTML = feed;
    }, [path,html]);
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  }
  await page.evaluate(() => {
    window.scrollTo(0, 0);
    document.documentElement.lang = 'zh-CN';
    document.querySelector('[data-testid="sidebarColumn"]').insertAdjacentHTML('beforeend', '<div class="premium">Premium</div>');
  });
  // The preceding calendar tests visited both public profiles.
  await until(async () => (await ids()).includes('profile:bob'));
  assert((await ids()).includes('profile:alice'));
  await worker.evaluate(() => chrome.storage.local.remove('postHistory'));
  await go('/home');
  const host = page.locator('#xpc-history');
  await host.waitFor();
  assert(await page.locator('.premium').isHidden());
  assert.deepEqual(await ids(), []);
  await go('/alice/status/11?s=20');
  await until(async () => (await ids())[0] === '11');
  assert(await page.locator('.premium').isVisible());
  assert.equal((await read()).entries[0].preview, '准备开始做视频了 今天终于剪完了第一期，明天发出来。');
  await go('/morning/status/12/video/1');
  await until(async () => (await ids())[0] === '12');
  assert.equal((await read()).entries[0].media, 'video');
  await go('/forest/status/13/photo/1', '<div role="dialog">' + feed + '</div>');
  await until(async () => (await ids())[0] === '13');
  assert.equal((await read()).entries[0].preview, '');
  await go('/alice/status/11', article(11, '<div data-testid="tweetText">详情</div><a href="/alice/status/11/analytics">Views</a>')
    .replace('<a href="/alice/status/11"><time', '<time').replace('</time></a>', '</time>'));
  await until(async () => (await read()).entries[0].preview === '详情');
  await go('/home');
  await go('/alice/status/11');
  await until(async () => (await ids())[0] === '11');
  assert.deepEqual(await ids(), ['11','13','12']);
  const profile = '<div data-testid="UserName"><div><span>爱丽丝</span></div><div><span>@Alice</span></div></div>';
  await go('/Alice', profile + article(99, '<div data-testid="tweetText">主页上的其他帖子</div>'));
  await until(async () => (await ids())[0] === 'profile:alice');
  assert.deepEqual(await ids(), ['profile:alice','11','13','12']);
  const visit = (await read()).entries[0];
  assert.equal(visit.name,'爱丽丝');
  await go('/home');
  await go('/alice', profile);
  await until(async () => (await read()).entries[0].visited > visit.visited);
  assert.deepEqual(await ids(), ['profile:alice','11','13','12']);
  await worker.evaluate(async () => {
    const {postHistory} = await chrome.storage.local.get('postHistory');
    delete postHistory.entries[1].kind;
    await chrome.storage.local.set({postHistory});
  });
  await go('/home');
  await host.waitFor();
  // Inspect the closed root through DevTools, without exposing history to page scripts.
  const { root } = await cdp.send('DOM.getDocument', { depth:-1, pierce:true });
  const { nodeId } = await cdp.send('DOM.querySelector', { nodeId:root.nodeId, selector:'#xpc-history' });
  const { node } = await cdp.send('DOM.describeNode', { nodeId, pierce:true });
  const { object } = await cdp.send('DOM.resolveNode', { backendNodeId:node.shadowRoots[0].backendNodeId });
  async function inspect(fn) {
    const response = await cdp.send('Runtime.callFunctionOn', { objectId:object.objectId,
      functionDeclaration:'function(){return (' + fn + ')(this)}', returnByValue:true });
    assert(!response.exceptionDetails, response.exceptionDetails?.exception?.description);
    return response.result.value;
  }
  async function click(selector) {
    const point = await inspect('root => {const n = root.querySelector(' + JSON.stringify(selector) + '); n.scrollIntoView({block:"nearest"}); const r=n.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]}');
    await page.mouse.click(...point);
  }
  await until(() => inspect(root => root.querySelectorAll('.entry').length === 4));
  assert.deepEqual(await inspect(root => [...root.querySelectorAll('.filters button')].map(n => n.textContent)), ['全部','用户','帖子']);
  assert.equal(await inspect(root => root.querySelector('.profile .preview').pathname), '/Alice');
  assert.match(await inspect(root => root.querySelector('.profile time').innerText), /^\d\d:\d\d$/);
  await page.mouse.move(0,0);
  if (process.env.HISTORY_SCREENSHOT) await page.locator('[data-testid="sidebarColumn"]').screenshot({path:process.env.HISTORY_SCREENSHOT});
  await click('[data-kind=profile]');
  assert.equal(await inspect(root => root.querySelectorAll('.entry').length), 1);
  assert.equal(await inspect(root => root.querySelector('.preview').innerText), '访问了个人主页');
  await click('[data-kind=post]');
  assert.equal(await inspect(root => root.querySelectorAll('.entry').length), 3);
  assert.deepEqual(await inspect(root => [...root.querySelectorAll('.preview')].map(a => a.textContent)), ['准备开始做视频了 今天终于剪完了第一期，明天发出来。','[图片]','[视频]']);
  assert.equal(await inspect(root => root.querySelector('.author').pathname), '/alice');
  assert.equal(await inspect(root => root.querySelector('.preview').pathname), '/alice/status/11');
  assert.equal(await inspect(root => root.querySelector('h3').innerText), '今天');
  assert.match(await inspect(root => root.querySelector('time').innerText), /2023/);
  await page.evaluate(() => { document.body.style.backgroundColor = '#15202b'; document.body.style.color = 'white'; document.documentElement.lang = 'ja'; });
  await until(() => inspect(root => root.querySelector('strong').innerText === '閲覧履歴'));
  assert.equal(await inspect(root => getComputedStyle(root.querySelector('.box')).backgroundColor), 'rgb(21, 32, 43)');
  await page.evaluate(() => { document.body.style.cssText = ''; document.documentElement.lang = 'zh-CN'; });
  await until(() => inspect(root => root.querySelector('strong').innerText === '浏览历史'));
  const [opened] = await Promise.all([ctx.waitForEvent('page', {timeout:4500}), click('.preview')]);
  await opened.waitForURL('https://x.com/alice/status/11', {timeout:4500});
  await opened.close();
  await page.bringToFront();
  await click('[data-kind=all]');
  await click('.profile .remove');
  await until(async () => (await ids()).length === 3);
  await until(() => inspect(root => !root.querySelector('.profile')));
  await click('[data-kind=profile]');
  assert(await inspect(root => !!root.querySelector('.empty')));
  await click('[data-kind=all]');
  await click('.remove');
  await until(async () => (await ids()).length === 2);
  await click('.actions');
  await click('.options button');
  await until(async () => (await read()).paused);
  const other = await ctx.newPage();
  await other.goto('https://x.com/alice/status/11');
  await other.locator('main').evaluate((n, html) => { n.innerHTML = html; }, feed);
  await other.waitForTimeout(300);
  assert.deepEqual(await ids(), ['13','12']);
  await page.bringToFront();
  await click('.actions');
  await click('.options button');
  await until(async () => !(await read()).paused);
  await worker.evaluate(async () => {
    const {postHistory} = await chrome.storage.local.get('postHistory');
    postHistory.entries = Array.from({length:1000}, (_,i) => ({...postHistory.entries[0], id:String(100+i), visited:Date.now()-172800000}));
    await chrome.storage.local.set({postHistory});
  });
  await other.bringToFront();
  await other.evaluate(() => { history.pushState({}, '', '/morning/status/12'); document.querySelector('main').append('test'); });
  await until(async () => (await ids())[0] === '12');
  await other.close();
  await page.bringToFront();
  assert.equal((await ids()).length,1000);
  assert.equal((await ids()).at(-1),'1098');
  await until(() => inspect(root => root.querySelectorAll('h3').length === 2));
  await page.evaluate(() => window.scrollTo(0, 600));
  await until(() => inspect(root => {
    const rect = root.querySelector('.box').getBoundingClientRect();
    return rect.top >= 72 && rect.bottom <= innerHeight;
  }));
  // A translated box can have the correct viewport rect but be completely
  // clipped by X's short sidebar after a timeline switch. Test hit targets.
  const filtersVisible = () => inspect(root => {
    const rect = root.querySelector('.filters').getBoundingClientRect();
    const search = document.querySelector('.search').getBoundingClientRect();
    return rect.top >= search.bottom && Math.abs(rect.left - search.left) < 3 &&
      document.elementFromPoint(rect.left + 20, rect.top + 10) === root.host;
  });
  await page.evaluate(() => {
    document.querySelector('[data-testid="sidebarColumn"]').style.overflow = 'clip';
    window.scrollTo(0, 900);
  });
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  assert(await filtersVisible(), 'History tabs must remain clickable when the sidebar clips overflow');
  for (const kind of ['profile','post','all','profile','all']) {
    await click('[data-kind=' + kind + ']');
    assert.equal(await inspect(root => root.querySelector('.filters [aria-pressed=true]').dataset.kind), kind);
    assert(await filtersVisible());
    assert.equal(await page.evaluate(() => scrollY), 900);
  }
  await click('[data-kind=post]');
  // Simulate switching For you / Following with a transient missing search
  // bar, then an old, hidden column alongside the new one.
  await page.evaluate(() => {
    const search = document.querySelector('.search');
    window.nextSearch = search.cloneNode(true);
    search.remove();
    document.querySelector('main').replaceChildren('Following');
  });
  await host.waitFor({state:'hidden'});
  await page.evaluate(() => {
    const side = document.querySelector('[data-testid="sidebarColumn"]');
    side.prepend(window.nextSearch);
    const stale = side.cloneNode(true);
    stale.style.display = 'none';
    side.before(stale);
  });
  await host.waitFor();
  assert.equal(await host.count(), 1);
  assert.equal(await inspect(root => root.querySelector('.filters [aria-pressed=true]').dataset.kind), 'post');
  await page.evaluate(() => document.querySelector('[data-testid="sidebarColumn"]').remove());
  await until(filtersVisible);
  await page.addStyleTag({content:'@media (max-width: 960px) { [data-testid="sidebarColumn"] {display:none} }'});
  const viewport = page.viewportSize();
  await page.setViewportSize({width:800,height:viewport.height});
  await host.waitFor({state:'hidden'});
  await page.setViewportSize(viewport);
  await until(filtersVisible);
  assert.equal(await inspect(root => root.querySelector('.filters [aria-pressed=true]').dataset.kind), 'post');
  const background = await ctx.newPage();
  await background.bringToFront();
  await page.bringToFront();
  await background.close();
  await until(filtersVisible);
  await click('[data-kind=all]');
  console.log('History remains visible across filter, timeline and browser tab changes OK');
  assert(await inspect(root => {const list = root.querySelector('.entries');return list.scrollHeight > list.clientHeight}));
  await click('.more');
  assert.equal(await inspect(root => root.querySelectorAll('.entry').length),20);
  await click('.actions');
  page.once('dialog', d => d.dismiss());
  await click('.options .danger');
  assert.equal((await ids()).length,1000);
  await click('.actions');
  page.once('dialog', d => d.accept());
  await click('.options .danger');
  await until(async () => (await ids()).length === 0);
  await until(() => inspect(root => !!root.querySelector('.empty')));
  assert(await worker.evaluate(async () => !!(await chrome.storage.local.get('post:alice:105'))['post:alice:105']));
  console.log('Mixed history, filters, legacy entries, media, pause, cross-tab updates, 1000-entry limit and clearing OK');
};
