const CalendarLanguage = (() => {
  const options = { 'zh-CN':'简体中文', 'zh-TW':'繁體中文', en:'English', ja:'日本語' };
  const copy = {
    "zh-CN": {
      "title": "发帖日历",
      history:'浏览历史', today:'今天', yesterday:'昨天', more:'查看更多', actions:'历史记录选项',
      filter_all:'全部', filter_profile:'用户', filter_post:'帖子', visitedProfile:'访问了个人主页',
      empty_all:'访问过的用户和打开过的帖子会显示在这里。', empty_profile:'暂无用户访问记录。', empty_post:'暂无帖子浏览记录。',
      remove:'删除记录', clear:'清空浏览历史',
      confirmClear:'清空全部浏览历史？发帖日历不会受到影响。', photo:'[图片]', video:'[视频]', post:'[帖子]',
      "language": "语言",
      "auto": "跟随页面",
      "paused": "已暂停",
      "collapse": "收起",
      "expand": "展开",
      "prev": "上个月",
      "next": "下个月",
      "chooseYear": "选择年份",
      "chooseMonth": "选择月份",
      "thisMonth": "本月",
      "posts": "有原创帖",
      "openPost": "打开原帖",
      "jumpMissing": "该帖暂未加载，请在时间线中继续浏览后重试。",
      "empty": "无原创帖",
      "unknown": "暂无数据",
      "loading": "正在查询…",
      "error": "查询失败",
      "retry": "重试",
      "feedback": "用户反馈",
      "feedbackHint": "点击账号进入 X 主页，选择私信发送反馈。",
      "seenDays": "已记录 {posts} 条帖子 · 覆盖 {count} 天",
      "resume": "恢复记录",
      "pause": "暂停记录",
      "saveFailed": "保存失败，请重试",
    },
    "zh-TW": {
      "title": "發文日曆",
      history:'瀏覽紀錄', today:'今天', yesterday:'昨天', more:'查看更多', actions:'紀錄選項',
      filter_all:'全部', filter_profile:'使用者', filter_post:'貼文', visitedProfile:'瀏覽了個人檔案',
      empty_all:'瀏覽過的個人檔案和開啟過的貼文會顯示在這裡。', empty_profile:'尚無個人檔案瀏覽紀錄。', empty_post:'尚無貼文瀏覽紀錄。',
      remove:'刪除紀錄', clear:'清空瀏覽紀錄',
      confirmClear:'清空所有瀏覽紀錄？發文日曆不受影響。', photo:'[圖片]', video:'[影片]', post:'[貼文]',
      "language": "語言",
      "auto": "跟隨頁面",
      "paused": "已暫停",
      "collapse": "收合",
      "expand": "展開",
      "prev": "上個月",
      "next": "下個月",
      "chooseYear": "選擇年份",
      "chooseMonth": "選擇月份",
      "thisMonth": "本月",
      "posts": "有原創貼文",
      "openPost": "開啟原貼文",
      "jumpMissing": "這則貼文尚未載入，請繼續瀏覽時間軸後再試。",
      "empty": "無原創貼文",
      "unknown": "暫無資料",
      "loading": "正在查詢…",
      "error": "查詢失敗",
      "retry": "重試",
      "feedback": "使用者回饋",
      "feedbackHint": "點選帳號前往 X 個人頁面，透過私訊傳送意見。",
      "seenDays": "已記錄 {posts} 則貼文 · 涵蓋 {count} 天",
      "resume": "恢復記錄",
      "pause": "暫停記錄",
      "saveFailed": "儲存失敗，請重試",
    },
    "en": {
      "title": "Post calendar",
      history:'Browsing history', today:'Today', yesterday:'Yesterday', more:'Show more', actions:'History options',
      filter_all:'All', filter_profile:'Users', filter_post:'Posts', visitedProfile:'Visited profile',
      empty_all:'Profiles and posts you open will appear here.', empty_profile:'No profiles visited yet.', empty_post:'No posts opened yet.',
      remove:'Remove entry', clear:'Clear history',
      confirmClear:'Clear all browsing history? Your post calendar will be unaffected.', photo:'[Image]', video:'[Video]', post:'[Post]',
      "language": "Language",
      "auto": "Match page",
      "paused": "Paused",
      "collapse": "Collapse",
      "expand": "Expand",
      "prev": "Previous month",
      "next": "Next month",
      "chooseYear": "Choose year",
      "chooseMonth": "Choose month",
      "thisMonth": "This month",
      "posts": "Original posts available",
      "openPost": "Open post",
      "jumpMissing": "This post isn’t loaded yet. Keep browsing the timeline, then try again.",
      "empty": "No original posts",
      "unknown": "No data available",
      "loading": "Loading…",
      "error": "Could not load posts",
      "retry": "Retry",
      "feedback": "Feedback",
      "feedbackHint": "Open the X profile and choose Message to send feedback.",
      "seenDays": "{posts} posts · {count} days",
      "resume": "Resume recording",
      "pause": "Pause recording",
      "saveFailed": "Could not save. Try again.",
    },
    "ja": {
      "title": "投稿カレンダー",
      history:'閲覧履歴', today:'今日', yesterday:'昨日', more:'もっと見る', actions:'履歴の設定',
      filter_all:'すべて', filter_profile:'ユーザー', filter_post:'投稿', visitedProfile:'プロフィールを閲覧',
      empty_all:'閲覧したプロフィールと投稿がここに表示されます。', empty_profile:'閲覧したプロフィールはありません。', empty_post:'閲覧した投稿はありません。',
      remove:'履歴から削除', clear:'履歴を消去',
      confirmClear:'閲覧履歴をすべて消去しますか？投稿カレンダーには影響しません。', photo:'[画像]', video:'[動画]', post:'[投稿]',
      "language": "言語",
      "auto": "ページに合わせる",
      "paused": "一時停止中",
      "collapse": "折りたたむ",
      "expand": "展開",
      "prev": "前の月",
      "next": "次の月",
      "chooseYear": "年を選択",
      "chooseMonth": "月を選択",
      "thisMonth": "今月",
      "posts": "投稿あり",
      "openPost": "投稿を開く",
      "jumpMissing": "この投稿はまだ表示されていません。タイムラインを閲覧してからもう一度お試しください。",
      "empty": "投稿なし",
      "unknown": "データなし",
      "loading": "読み込み中…",
      "error": "読み込みに失敗しました",
      "retry": "再試行",
      "feedback": "フィードバック",
      "feedbackHint": "X のプロフィールを開き、ダイレクトメッセージでご意見をお送りください。",
      "seenDays": "記録済み {posts}件 · {count}日分",
      "resume": "記録を再開",
      "pause": "記録を一時停止",
      "saveFailed": "保存できませんでした。再試行してください。",
    }
  };
  const preferenceKey = 'calendarLanguage';

  function supported(tag) {
    if (typeof tag !== 'string') return undefined;
    const parts = tag.toLowerCase().replaceAll('_', '-').split('-');
    if (parts[0] === 'zh') {
      return parts.some(part => ['hant', 'tw', 'hk', 'mo'].includes(part)) ? 'zh-TW' : 'zh-CN';
    }
    return parts[0] === 'en' || parts[0] === 'ja' ? parts[0] : undefined;
  }

  function resolve(preference, page, browser) {
    return supported(preference) || supported(page) || supported(browser) || 'en';
  }

  function text(locale, name, count) {
    const label = copy[locale][name];
    return count === undefined ? label : label.replace('{count}', new Intl.NumberFormat(locale).format(count));
  }

  function stats(locale, posts, days) {
    const result = text(locale, 'seenDays', days).replace('{posts}', new Intl.NumberFormat(locale).format(posts));
    if (locale !== 'en') return result;
    return result.replace('posts', posts === 1 ? 'post' : 'posts').replace('days', days === 1 ? 'day' : 'days');
  }

  return { stats, options, preferenceKey, resolve, text };
})();
