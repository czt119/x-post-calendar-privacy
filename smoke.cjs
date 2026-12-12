const path = require('node:path');
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
(async () => {
  const ext = path.resolve('extension');
  const ctx = await chromium.launchPersistentContext('', {
    executablePath:process.env.CHROME_PATH,
    headless:true, args:['--headless=new','--disable-background-networking',
      '--disable-extensions-except='+ext,'--load-extension='+ext],
    ignoreDefaultArgs:['--disable-extensions']
  });
  try {
    const page = ctx.pages()[0];
    const cdp = await ctx.newCDPSession(page);
    console.log((await cdp.send('Browser.getVersion')).product);
    page.setDefaultTimeout(4500);
    page.on('pageerror', e => console.log(e.message));
    if (process.env.CONTENT_TEST) {
      await page.addInitScript(() => {
        let onMessage;
        const emptyEvent = {addListener() {}};
        chrome.webNavigation = {onHistoryStateUpdated:emptyEvent};
        const records = {};
        chrome.storage = {local:{get:async keys => Object.fromEntries(
          Object.entries(records).filter(([key]) => !keys || keys.includes(key))
        ),set:async rows => Object.assign(records,rows)}};
        chrome.runtime = {
          onMessage:{addListener(fn) {onMessage ||= fn}},
          sendMessage: msg => new Promise(resolve => onMessage(msg,{origin:location.origin},resolve))
        };
      });
    }
    await ctx.route('https://x.com/**', route => route.fulfill({ contentType:'text/html;charset=utf-8',body:`
      <!doctype html><html lang="zh-CN"><style>body{margin:0;font:16px Arial;display:flex;gap:30px;color:#10212e}main{width:600px;min-height:1800px}aside{width:350px}
      [data-testid="sidebarColumn"]{height:620px}
      .search{position:fixed;top:0;width:350px;background:white;z-index:2;padding:8px 0}
      input{box-sizing:border-box;width:100%;height:46px;border-radius:24px;border:1px solid #ccd6dd;padding:0 16px}
      .card{min-height:255px;border:1px solid #eee;border-radius:16px}</style>
      <main data-testid="primaryColumn"><div data-testid="UserName"><span>@alice</span></div>
      <nav><div role="tablist">帖子</div></nav><section role="region">原始时间线</section></main>
      <aside data-testid="sidebarColumn"><div class="search"><form role="search"><input placeholder="搜索"></form></div>
      <div class="card"><section><div data-testid="trend">热点</div></section></div>
      <div class="card"><aside><div data-testid="UserCell">推荐</div></aside></div><footer style="position:relative;z-index:1">Terms · Privacy · Cookies</footer></aside>` }));
    await page.goto('https://x.com/alice');
    if (process.env.CONTENT_TEST) {
      for (const file of ['calendar.js','language.js','local.js','history-data.js','background.js','history.js','content.js']) {
        await page.addScriptTag({path:path.join(ext,file)});
      }
    } else {
      assert(ctx.serviceWorkers().some(w=>w.url().endsWith('/background.js')));
    }
    const cal = page.locator('#xpc-calendar');
    async function expectPost(id, click) {
      const worker = ctx.serviceWorkers()[0];
      await worker.evaluate(() => {
        self.openedPost = new Promise(resolve => {
          function created(tab) {
            if (tab.frameId !== 0 || !tab.url.startsWith("https://x.com/")) return;
            chrome.webNavigation.onBeforeNavigate.removeListener(created);
            resolve(tab.url);
          }
          chrome.webNavigation.onBeforeNavigate.addListener(created);
        });
      });
      const [tab] = await Promise.all([ctx.waitForEvent('page',{timeout:5000}), click()]);
      assert.equal(await worker.evaluate(() => Promise.race([self.openedPost, new Promise(resolve => setTimeout(resolve,4000))])), 'https://x.com/alice/status/' + id);
      await tab.close();
      await page.bringToFront();
    }
    const missingPost = cal.getByText('该帖暂未加载，请在时间线中继续浏览后重试。', {exact:true});
    const language = cal.locator('.language > button');
    async function checkMenu(menu) {
      assert(await menu.evaluate(n => {
        const rect = n.getBoundingClientRect();
        const box = n.closest('.box').getBoundingClientRect();
        const host = n.getRootNode().host;
        return rect.bottom <= box.bottom && rect.right <= box.right &&
          document.elementFromPoint(rect.left + 12, rect.bottom - 12) === host;
      }), 'Menu must stay inside the calendar and above the sidebar footer');
    }
    const languageMenu = cal.locator('.language-picker');
    await cal.getByText('发帖日历', {exact:true}).waitFor();
    await cal.getByText('已记录 0 条帖子 · 覆盖 0 天').waitFor();
    const feedback = cal.getByRole('button',{name:'用户反馈'});
    const profile = cal.locator('.feedback-info a');
    assert(await profile.isHidden());
    await feedback.click();
    assert(await profile.isVisible());
    assert.equal(await profile.getAttribute('href'),'https://x.com/Timbaku8hy');
    await feedback.click();
    assert(await profile.isHidden());
    const centers = await cal.locator('.nav > button').evaluateAll(buttons => buttons.map(button => {
      const rect = button.getBoundingClientRect();
      return rect.y + rect.height / 2;
    }));
    assert.equal(new Set(centers).size,1);
    await language.click({ position:{x:5, y:16} });
    assert.equal(await language.getAttribute('aria-expanded'),'true');
    assert.equal(await languageMenu.getByRole('button').count(),5);
    await checkMenu(languageMenu);
    const langBox = await language.boundingBox();
    assert((await languageMenu.boundingBox()).y >= langBox.y + langBox.height);
    await page.keyboard.press('Escape');
    assert.equal(await language.getAttribute('aria-expanded'),'false');
    await language.press('Enter');
    await languageMenu.waitFor();
    await page.locator('input').click();
    assert.equal(await language.getAttribute('aria-expanded'),'false');
    await cal.locator('.nav .trigger').first().click();
    await cal.locator('.years button').first().click();
    await cal.locator('.nav .trigger').last().click();
    await cal.locator('.picker button').first().waitFor();
    assert.equal(await cal.locator('.picker button').count(),12);
    assert.equal(await cal.locator('.picker button:enabled').count(),12 - new Date().getMonth());
    await page.keyboard.press('Escape');
    assert.equal(await cal.locator('.picker').count(),0);
    await cal.getByText('本月',{exact:true}).click();
    await page.evaluate(() => {
      const feed = document.querySelector('section[role=region]');
      const date = new Date();
      for (const hour of [10, 14]) {
        const time = new Date(date.getFullYear(),date.getMonth()-1,2,hour);
        feed.insertAdjacentHTML('beforeend', `<article data-testid="tweet" style="margin-top:240px"><a href="/alice/status/${hour}"><time datetime="${time.toISOString()}">日期</time></a><div data-testid="tweetText">上月帖子</div></article>`);
      }
    });
    assert(await page.locator('input').isVisible());
    assert(await page.locator('[data-testid=trend]').isHidden());
    assert.equal(await page.locator('.card:visible').count(),0);
    async function checkGap() {
      const bar = await page.locator('.search').boundingBox();
      const box = await cal.locator('.box').boundingBox();
      const gap = box.y - bar.y - bar.height;
      assert(gap >= 10 && gap <= 20, 'Unexpected calendar gap: ' + gap);
    }
    await checkGap();
    await page.evaluate(() => window.scrollTo(0, 260));
    await page.waitForFunction(() => window.scrollY === 260 && document.querySelector('#xpc-calendar').shadowRoot.querySelector('.box').getBoundingClientRect().top >= 72);
    await checkGap();
    await page.locator('input').evaluate(input => {input.style.height='60px'});
    await page.waitForFunction(() => {
      const box = document.querySelector('#xpc-calendar').shadowRoot.querySelector('.box');
      return box.getBoundingClientRect().top >= document.querySelector('.search').getBoundingClientRect().bottom + 10;
    });
    await checkGap();
    await page.evaluate(() => window.scrollTo(0, 0));
    await cal.locator('.selected.posts').waitFor();
    await cal.getByText('本月',{exact:true}).click();
    await cal.getByLabel('上个月').click();
    await cal.locator('.posts').first().click();
    const selected = cal.locator('button.selected');
    assert.equal(await selected.getAttribute('aria-pressed'),'true');
    assert.equal(page.url(),'https://x.com/alice');
    const latest = page.locator('article').filter({has:page.locator('a[href="/alice/status/14"]')});
    const latestBox = await latest.boundingBox();
    assert(latestBox.y >= 0 && latestBox.y <= 90);
    await selected.hover();
    assert.equal(await selected.evaluate(n => getComputedStyle(n).backgroundColor), 'rgb(29, 155, 240)');
    const dayCells = cal.locator('.grid .date-cell');
    for (const zoom of [1, 1.25, 1.5]) {
      await page.locator('body').evaluate((body, value) => { body.style.zoom = value }, zoom);
      assert(await dayCells.evaluateAll(cells => cells.every(cell => {
        const center = selector => {
          const rect = cell.querySelector(selector).getBoundingClientRect();
          return rect.left + rect.width / 2;
        };
        return Math.abs(center('.date-number') - center('.date-dot')) < 0.25;
      })));
    }
    await page.locator('body').evaluate(body => { body.style.zoom = '' });
    await page.mouse.move(0, 0);
    // Restoring zoom can redraw the calendar between resolving a locator and
    // reading its style. Read the current cell in the same frame.
    await page.waitForFunction(() => {
      const day = document.querySelector('#xpc-calendar').shadowRoot.querySelector('button.selected');
      return day && getComputedStyle(day).backgroundColor === 'rgb(29, 155, 240)';
    });
    assert(await page.locator('section[role=region]').isVisible());
    assert.equal(await page.locator('#xpc-results').count(),0);
    await cal.getByRole('button', {name:'收起', exact:true}).click();
    await cal.locator('.grid').waitFor({state:'hidden'});
    assert.equal(await cal.getByRole('button', {name:'展开', exact:true}).getAttribute('aria-expanded'),'false');
    await cal.getByRole('button', {name:'展开', exact:true}).click();
    assert(await selected.isVisible());
    assert.equal(await selected.getAttribute('aria-pressed'),'true');
    await checkGap();
    if (process.env.PREVIEW_PATH) {
      await cal.locator('.nav .trigger').last().click();
      await cal.locator('.box').screenshot({path:process.env.PREVIEW_PATH});
      await page.keyboard.press('Escape');
    }
    if (!process.env.CONTENT_TEST) {
      await language.click();
      await languageMenu.getByRole('button', { name:'English' }).click();
      assert(await page.locator('section[role=region]').isVisible());
      await cal.getByText('Post calendar').waitFor();
      await page.evaluate(() => {document.documentElement.lang = 'ja'});
      await page.reload();
      await cal.getByText('Post calendar').waitFor();
      assert.equal(await language.textContent(),'English');
      await language.click();
      await languageMenu.getByRole('button', { name:'Match page' }).click();
      await cal.getByText('发帖日历').waitFor();
      await page.evaluate(() => {document.documentElement.lang = 'zh-HK'});
      await cal.getByText('發文日曆').waitFor();
      await page.evaluate(() => {document.documentElement.lang = 'ja'});
      await cal.getByText('投稿カレンダー').waitFor();
      await page.evaluate(() => {document.documentElement.lang = 'zh-CN'});
      await cal.getByText('发帖日历').waitFor();
      await cal.getByText('本月', {exact:true}).click();
      await page.evaluate(() => {
        window.scrollTo(0, 0);
        const date = new Date();
        date.setDate(1);
        date.setHours(0,0,0,0);
        const feed = document.querySelector('section[role=region]');
        function add(id, author, extra, text, margin = 0, seconds = 0) {
          const timestamp = new Date(+date + seconds * 1000);
          feed.insertAdjacentHTML('beforeend', `<article data-testid="tweet" style="margin-top:${margin}px">
            <div data-testid="User-Name"><a href="/${author}/status/${id}"><time datetime="${timestamp.toISOString()}">日期</time></a></div>
            ${extra}<div data-testid="tweetText">${text}</div></article>`);
        }
        add(100,'alice','','本地原创' + '长文本测试'.repeat(30));
        add(101,'alice','<div>Replying to @bob</div>','回复');
        add(102,'alice','<div data-testid="quoteTweet"></div>','引用');
        add(103,'bob','','其他账号');
        add(104,'alice','<div data-testid="socialContext">Reposted</div>','转发');
        add(105,'alice','','滚动后可见',900,1);
      });
      await cal.locator('.posts').first().waitFor();
      const worker = ctx.serviceWorkers()[0];
      const records = await worker.evaluate(async () => {
        const stored = await chrome.storage.local.get(null);
        return Object.keys(stored).filter(key => /^post:alice:10\d$/.test(key));
      });
      assert.deepEqual(records,['post:alice:100']);
      assert.equal(await cal.locator('.empty').count(),0);
      await page.getByText('滚动后可见').scrollIntoViewIfNeeded();
      await worker.evaluate(async () => {
        for (let i = 0; i < 40; i++) {
          if ((await chrome.storage.local.get('post:alice:105'))['post:alice:105']) return;
          await new Promise(resolve => setTimeout(resolve,50));
        }
        throw new Error('Scrolled post missing');
      });
      await page.reload();
      await cal.locator('.posts').first().waitFor();
      await cal.getByText('暂停记录').click();
      await cal.getByText('已暂停', {exact:true}).waitFor();
      await cal.getByText('恢复记录').click();
      await cal.getByText('暂停记录').waitFor();
      await page.evaluate(() => window.scrollTo(0, 240));
      const anchor = await worker.evaluate(async () => (await chrome.storage.local.get('post:alice:105'))['post:alice:105'].anchorY);
      assert(Number.isFinite(anchor));
      await cal.getByText('已记录 2 条帖子 · 覆盖 1 天').waitFor();
      await expectPost('105', () => cal.locator('.posts').first().click());
      assert.equal(page.url(),'https://x.com/alice');
      assert.equal(await page.evaluate(() => window.scrollY),240);
      await cal.locator('.post-choice .trigger').click();
      await checkMenu(cal.locator('.post-picker'));
      const choices = cal.locator('.post-picker button');
      assert.equal(await choices.count(),2);
      assert(await cal.locator('.post-picker').evaluate(n => n.scrollWidth <= n.clientWidth));
      await expectPost('100', () => choices.last().click());
      await page.evaluate(() => {
        const now = new Date();
        const timestamp = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 1).toISOString();
        document.querySelector('section[role=region]').insertAdjacentHTML('beforeend', `
          <article data-testid="tweet" style="margin-top:620px">
            <a href="/alice/status/105"><time datetime="${timestamp}">日期</time></a>
            <div data-testid="tweetText">已加载原帖</div>
          </article>`);
      });
      await cal.locator('.posts').first().click();
      await missingPost.waitFor({state:'hidden'});
      const loaded = await page.locator('article').getByText('已加载原帖',{exact:true}).boundingBox();
      assert(loaded.y >= 0 && loaded.y <= 120);
      await cal.getByText('本月',{exact:true}).click();
      await selected.waitFor({state:'detached'});
      await page.evaluate(() => {
        const target = document.querySelector('a[href="/alice/status/105"]').closest('article');
        const older = target.cloneNode(true);
        older.querySelector('a').href = '/alice/status/99';
        older.querySelector('time').dateTime = new Date(Date.parse(target.querySelector('time').dateTime) - 86400000).toISOString();
        older.querySelector('div').textContent = '较早的帖子';
        target.replaceWith(older);
        window.scrollTo(0, 0);
        const start = scrollY;
        window.addEventListener('scroll', function mount() {
          if (scrollY <= start) return;
          window.removeEventListener('scroll', mount);
          older.replaceWith(target);
        });
      });
      await cal.locator('.posts').first().click();
      await page.locator('article').getByText('已加载原帖',{exact:true}).waitFor({timeout:4000});
      await page.waitForFunction(() => Math.abs(document.querySelector('a[href="/alice/status/105"]').closest('article').getBoundingClientRect().top - 72) < 2, null, {timeout:4000});
      assert.equal(page.url(),'https://x.com/alice');
      // X mounts the row before the extension's next retry confirms its ID.
      await selected.waitFor();
      console.log('Local filtering, scroll position, persistence and in-page retry OK');
    }
    const days = await page.evaluate(() => {
      const feed = document.querySelector('section[role=region]');
      feed.replaceChildren();
      window.scrollTo(0, 0);
      const now = new Date();
      return [[-3,1],[-1,3],[-1,2],[-2,28]].map(([offset,day], i) => {
        const date = new Date(now.getFullYear(), now.getMonth()+offset, day, 12);
        feed.insertAdjacentHTML('beforeend', `<article data-testid="tweet" style="height:${i ? 300 : 270}px">
          ${i ? '' : '<div data-testid="socialContext">Pinned</div>'}
          <a href="/alice/status/${200+i}"><time datetime="${date.toISOString()}">日期</time></a>
          <div data-testid="tweetText">联动测试${i}</div></article>`);
        return [date.getFullYear(),date.getMonth()+1,day].map(n=>String(n).padStart(2,'0')).join('-');
      });
    });
    async function readAt(y, index) {
      await page.evaluate(top => window.scrollTo(0, top), y);
      await cal.locator(`.selected.posts[data-day="${days[index]}"]`).waitFor();
      assert.equal(await selected.count(), 1);
    }
    await readAt(10, 1); // The pinned post covers the reading line.
    await readAt(320, 1); // The center of the screen already shows the next post.
    await readAt(420, 2);
    await readAt(720, 3);
    await cal.getByText('本月',{exact:true}).click();
    await page.evaluate(() => document.querySelector('section[role=region]').append('更新'));
    await page.waitForTimeout(200);
    assert.equal(await selected.count(),0);
    assert.equal(await cal.locator('.nav .trigger').last().textContent(),(new Date().getMonth()+1)+'月');
    await readAt(420, 2);
    await page.locator('article').nth(1).evaluate(row => {row.style.height='100px'});
    await cal.locator(`[data-day="${days[1]}"]`).click();
    await page.waitForTimeout(200);
    assert.equal(await selected.getAttribute('data-day'),days[1]);
    console.log('Reading line, pinned post, manual month and bidirectional month sync OK');
    await page.evaluate(()=>{history.pushState({},'', '/bob');document.querySelector('span').textContent='@bob'});
    await cal.locator('.selected').waitFor({state:'detached'});
    await cal.getByText('发帖日历', {exact:true}).waitFor();
    assert.equal(await cal.count(),1);
    assert.equal(await cal.locator('.nav .trigger').last().textContent(),(new Date().getMonth()+1)+'月');
    await page.evaluate(()=>{history.pushState({},'', '/home');document.querySelector('span').remove()});
    await cal.waitFor({state:'detached'});
    await page.locator('#xpc-history').waitFor();
    assert(await page.locator('input').isVisible());
    assert.equal(await page.locator('.card:visible').count(),0);
    await page.evaluate(()=>{history.pushState({},'', '/explore');document.querySelector('main').append('探索')});
    await page.locator('#xpc-history').waitFor({state:'detached'});
    assert(await page.locator('[data-testid=trend]').isVisible());
    assert.equal(await page.locator('.card:visible').count(),2);
    if (!process.env.CONTENT_TEST) await require('./history-smoke.cjs')(ctx, page, cdp);
    console.log('UI OK');
  } finally {
    await ctx.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1});


