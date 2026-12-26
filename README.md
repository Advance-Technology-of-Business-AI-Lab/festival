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

## 朋友祝福与照片树

默认文案已改为轻松自然的朋友祝福。首页圣诞树支持 10 个挂点，点击可以放照片、留言或星星、热饮等小挂件；「装饰圣诞树」打开大树编辑视图。

照片在当前浏览器中裁成方形缩略图后保存，不会自动上传到 GitHub 或其他服务。支持 JPG、PNG、WebP、GIF 首帧等常见格式，单文件最大 15 MB。每个挂点可以更换或取下。浏览器存储被禁用或容量不足时，页面会提示导出备份。

**发送带照片的树：** 点击「导出祝福文件」，生成包含照片、文案、样式与脚本的独立 HTML。把文件发给朋友，用浏览器打开即可离线查看并继续装饰。文件中的照片和留言可被收到文件的人查看。双方的后续修改分别保存在各自的设备，修改后需再次导出发送。

**网页链接：** 现有「生成专属祝福链接」仅包含文字，不能同步本地照片。照片树不是公开图片托管或多人实时协作服务。需要网页链接直接展示固定照片时，可另行指定可以公开的素材再发布。

新增 `tree.js` 负责挂点、照片处理、保存和独立文件导出。导出功能支持再次导出收到的独立文件。
