# Family Hub 1.3

A free, client-side, English family dashboard designed for iPad Air 2 (iPadOS 15 Safari), landscape 4:3. No framework, accounts, paid API, server, analytics or advertising. Personal records are entered on the device and never uploaded by the app.

## 首次部署（只需一次，推荐在电脑上操作）

1. 解压 `Family-Hub-V1.3.zip`，找到 `family-hub` 文件夹。
2. 登录或注册免费 GitHub 账号：https://github.com/ 。创建 **Public** repository，命名 `family-hub`，可勾选 Add a README。
3. 在仓库 Code 页面选择 Add file → Upload files。打开解压后的 `family-hub` 文件夹，把里面的文件（包括 index.html、styles.css、logic.js、app.js、manifest.json、sw.js、两个 PNG 图标、README.md）上传至仓库根目录。不是把 zip 或整个外层文件夹上传。`.nojekyll` 是可选的空文件；若隐藏文件无法选择，可以忽略它。Commit changes。
4. Settings → Pages → Build and deployment → Source: Deploy from a branch → Branch: main → /(root) → Save。
5. 等 GitHub Pages 显示发布成功，打开页面提供的网址。通常为 `https://你的GitHub用户名.github.io/family-hub/`。公开仓库只放通用程序，**不要上传个人备份 JSON、照片或隐私信息**。
6. 用 iPad Safari 打开该网址，Share → Add to Home Screen → Add。回到主屏幕点击 Family Hub 图标。首次联网加载完成后，之后可直接点击图标打开；不需要登录 GitHub。

官方说明：https://docs.github.com/en/pages/quickstart

## 首次配置（在最终的主屏幕应用内完成）

- Family → Quick family setup：输入宝宝姓名、宝宝生日、父母生日、结婚纪念日。跳过的日期可以以后在 Family → Add special day 中添加。
- Home → Today’s Reminders / Up Next → + Add：添加提醒或日程，可选负责人、日期、时间、重复周期和备注。
- Weather 默认 North York / Toronto，摄氏度。设置坐标可修改同一时区内的天气位置。Toronto 时区固定。当天 00:00–23:00 的逐小时数据是天气模型预报，并非过去时段的实测记录。7 天包括今天。
- Settings → Appearance: Automatic；Clock: 24-hour；Night sleep display 默认 23:00–07:00（点屏幕可临时唤醒 10 分钟）。也可以关闭夜间休眠显示。
- Settings → Export backup：把 JSON 保存到 Files/iCloud Drive 等私人位置。Import backup 会替换当前数据，先备份。Safari 标签页和主屏幕应用在部分旧系统中可能使用不同的存储，所以安装完成后再录入资料，并在同一个入口使用。

## 长时间显示

在 iPad 上 Settings → Display & Brightness → Auto-Lock → Never（若低电量模式开启可能需要先关闭）；控制中心设为舒适低亮度并锁定横屏。Guided Access 可选，先确认退出方法。屏幕休眠模式只是黑色页面，不能关闭 LCD 背光或改变物理亮度。iPad 重启或系统退出应用后需手动重新打开。不要让电池鼓包、异常发热、老化严重的设备长期插电；建议先在看管下测试，不建议未经检查就 24 小时无人值守充电。稳固支架和电源线应远离儿童、宠物及热源。

## 功能与边界

- Home: time/date, current and feels-like temperature, compact 7-day forecast, month, reminders, next events, age and family countdowns.
- Weather: 24 hourly forecast slots, actual/apparent temperature curves, precipitation probability, 7 days, humidity, wind speed, sunrise/sunset. Open-Meteo refresh every 30 minutes; cached weather is marked stale if older than 1 hour, and no fabricated data is shown when unavailable. Weather service may be unavailable/change terms. No weather warning service is included.
- Calendar: Ontario ESA holidays, federal holidays and selected observances, marked dates and editable family schedule. The displayed dates are calendar dates, not substitute days or a particular employer's holiday policy.
- Reminders: once, daily, weekly, biweekly, monthly, yearly, custom interval. Recurring tasks show the most recent occurrence; older missed repeats do not pile up. No OS-level notification, external calendar integration or cloud sync.
- Family: child age / days old, birthdays, anniversary, annual or one-time dates. Feb 29 anniversaries use Feb 28 in non-leap years. Month-end recurrences use the last valid day of shorter months.
- Settings: local data/JSON backup, theme, clock, sleep, idle return. LocalStorage can be cleared by the OS/browser; back up regularly. Other users of the same device can see the data.
- Offline: service worker caches application shell on HTTPS after successful load; data are stored separately. Offline support depends on Safari storage retention. If weather cannot be refreshed, core local features remain usable as long as browser cache/storage survives.
- Free for personal use: GitHub Pages public repository, Open-Meteo non-commercial API. No paid plan needed for this design; no guarantee that third-party policies remain unchanged. Open-Meteo attribution: https://open-meteo.com/ ; terms: https://open-meteo.com/en/terms

## 开发和测试

No build step. `node test-logic.js` runs 17 date/time/recurrence assertions. A local HTTP server can be used on a development machine (`python3 -m http.server 8000`, then open http://localhost:8000); not required for daily use. The final app must be served over HTTPS for offline installation. Target Safari 15, but real-device testing is still required.

真机验收：横屏首页可读；点击天气看到 24 小时及 7 天；新增一条提醒和事件、勾选完成、退出重开检查保存；导出备份；联网成功打开后断网重新打开检查核心功能；检查自动昼夜切换；连续亮屏测试并监控温度。
