# X 发帖日历 1.0.0

在 chrome://extensions 开启开发者模式，加载 extension 目录，刷新桌面版 X 公开主页。日历位于右侧搜索框下，窄窗口需加宽。主页记录默认开启，可在日历底部暂停或恢复。按本地时区显示最近一年浏览过的可识别原创帖，未记录的日期不代表没有发帖。

仅使用 Chrome 本地扩展存储，无需服务端、密钥或付费查询。数据和删除方法见 release/privacy.html。旧后端备份不参与构建，请勿发布。

运行 node --test calendar.test.mjs 检查日期和分组逻辑。安装 Playwright 后，设置 CHROME_PATH 为支持加载未打包扩展的 Chromium 可执行文件，再运行 node smoke.cjs 测试模拟主页。

商店材料见 release/store-listing.txt。上传扩展时仅使用 x-post-calendar-1.0.0.zip。更新版本后从 extension 目录内部打包，确保 manifest.json 位于压缩包根目录。
# x-post-calendar-privacy
