# Festival · little celebrations

给特别的人，一份可以打开的节日祝福。圣诞与元旦双主题的静态 HTML 页面，可直接部署到 GitHub Pages。

## 页面

- 圣诞：独立 SVG 圣诞树、圣诞老人、小驯鹿、星光和分层雪地。
- 元旦：独立 SVG 小朋友、灯笼、小兔子、烟花和分层雪地。
- 北京时间跨年倒计时，元旦当天显示「新年快乐」。
- 点击拆信；点击许愿；默认开启背景动画；遵从系统减少动态效果偏好。
- 由离开的主题角色送场：圣诞→元旦时，圣诞老人搬树从左往右；元旦→圣诞时，小朋友带鞭炮从右往左。
- 页面不显示动效开关；系统减少动态效果会暂停背景动画，主动点击节日切换仍会播放角色送场。
- 转场在切到后台、改变窗口大小时会完成并清理，不阻塞后续操作。
- 手机与桌面布局；无外部字体、外链图片、分析脚本或音乐。当前页面全部由独立 SVG 和 CSS 图层组成，不使用整幅背景图。
- 自定义称呼、落款和祝福，生成可直接分享的链接。

## 首次启用 GitHub Pages

1. 打开 [Settings → Pages](https://github.com/Advance-Technology-of-Business-AI-Lab/festival/settings/pages)。
2. 在 **Build and deployment → Source** 选择 **GitHub Actions**。
3. 打开 [Actions](https://github.com/Advance-Technology-of-Business-AI-Lab/festival/actions)，选择 **Deploy holiday greetings**，点击 **Run workflow**。
4. 测试与部署成功后，访问：
   - [圣诞祝福](https://advance-technology-of-business-ai-lab.github.io/festival/?theme=christmas)
   - [元旦祝福](https://advance-technology-of-business-ai-lab.github.io/festival/?theme=newyear)

之后推送 main 会自动测试并部署。工作流只上传站点文件，不发布测试与仓库文档。

如果无需 Actions，也可在 Pages 里选择 **Deploy from a branch → main → /(root) → Save**，根目录已包含 index.html 与 .nojekyll。

## 定制

简单方式：页面底部点「写下我们的名字」，填入称呼、落款和想说的话，再生成并复制链接。祝福存储于链接的 fragment 中；不写入 GitHub 仓库，不向后端提交。**收到完整链接的人可以读到内容，它不是加密私信。** 长祝福会产生较长链接。

永久修改默认内容：编辑 `config.js` 中的 `recipient`、`sender`、`christmasMessage`、`newyearMessage`，提交到 main 即可。默认主题由 `defaultTheme` 控制；也可用 `?theme=christmas` 或 `?theme=newyear` 指定。仓库和默认祝福均为公开内容。

## 本地预览与验证

在仓库目录运行 `python -m http.server 8000`，打开 http://localhost:8000 。

浏览器测试：
```sh
npm install --no-save @playwright/test
npx playwright install chromium
npx playwright test
```

测试会自动启动本地预览服务器，覆盖双主题、信件、定制链接、动效开关、手机布局与元旦日期边界。

## 文件

| 文件 | 用途 |
| --- | --- |
| index.html | 结构与对话框 |
| style.css | 双主题、手机布局与动效 |
| app.js | 主题切换、倒计时、粒子动画、分享 |
| config.js | 可编辑的默认祝福 |
| favicon.svg | 爱心图标 |
| 内联 SVG | 各个独立角色与道具，可分别动画 |
| tests/ | 浏览器交互测试 |
| .github/workflows/pages.yml | 验证与部署 |

页面无需构建、数据库或服务端，后续节日可沿用同一仓库扩展。

## 公开照片树

访问原网址会读取 `tree.public.json`，所有访客看到同一份已发布的照片和留言。访客不需要登录，默认只浏览。旧的本地草稿不会覆盖公开页面。

[打开管理页](https://advance-technology-of-business-ai-lab.github.io/festival/?theme=christmas&manage=1)

在管理页上传照片、写留言或挑小挂件，点击「挂到树上」保存草稿，再点击「公开发布 · 所有人可见」。旧版保存在同一浏览器中的草稿会保留在管理页。

### 发布权限

发布使用 GitHub 官方 Contents API，将照片树更新为本仓库 main 分支的 `tree.public.json`，触发既有 Pages 自动部署。无需新增数据库或服务器。

首次使用在 GitHub 创建 Fine-grained personal access token：Resource owner 选择 Advance-Technology-of-Business-AI-Lab，Repository access 仅 festival，Contents 设为 Read and write。组织如要求审批，须先获批准。每次在管理页的发布窗口输入令牌；不要把令牌发在聊天、链接或仓库文件里。客户端仅把令牌发送给 api.github.com，本次操作结束后清空，不写入 localStorage、照片、导出文件或 URL。

公开照片和留言会进入公开 Git 仓库，任何人都可读取，旧版本可能仍保留在提交历史中。只发布你愿意公开的内容。

点击发布后先显示「已提交，正在发布」，只有检测到公开网址的数据 revision 已更新，才显示「已上线」。一般需要一两分钟。失败、网络不确定或超时时保留草稿并提示检查部署，不自动重试写入。

### 并发与草稿

每次发布前检查编辑基线的 revision，并携带 GitHub 当前文件 SHA 更新；如果公开内容已被别人修改，会阻止覆盖。点击「载入已发布的树」可开始基于新版本重新编辑；需要保留旧草稿时先导出备份。

照片默认压缩为方形缩略图保存，支持 JPG、PNG、WebP、GIF 首帧等常见格式，单图最大 15 MB。主页提供 10 个挂点，可查看、更换和取下。

### 备份与独立文件

「导出备份文件」仍可生成包含照片、文字、样式和脚本的独立 HTML，用于备份和离线阅读。离线文件自身不能更新网站，需回在线管理页发布。后续公开照片直接分享原网页链接即可，不需要再发送文件。

官方接口说明：[Repository contents](https://docs.github.com/en/rest/repos/contents?apiVersion=2026-03-10)。
