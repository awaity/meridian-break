# 破拆行动 · Meridian Break

[进入街区](https://awaity.github.io/meridian-break/)

在时间内回收所有保险箱。开场使用方向键或关卡两侧箭头选关。菱形指示当前目标，箱子落下后走到回收范围内；提前解开的后续目标会在前一个回收后自动出现。街区内车辆、碎块和保险箱使用 Rapier 刚体模拟。

| 委托 | 时限 | 目标 | 回收范围 |
| --- | ---: | ---: | ---: |
| 顶层委托 | 90 秒 | 1 个 | 30 m |
| 双翼档案 | 72 秒 | 2 个 | 12 m |
| 夜幕清场 | 55 秒 | 3 个 | 8 m |

| 操作 | 电脑 | 手机 / 平板 |
| --- | --- | --- |
| 移动 | WASD | 左下摇杆 |
| 视角 | 方向键或拖动画面 | 拖动画面 |
| 破拆脉冲 | 鼠标左键或空格，可长按 | 闪电按钮 |
| 变焦 | 按住右键或点击右侧按钮 | 右侧对焦按钮 |
| 保险箱落下后回收 | E 或点击回收标识 | 点回收标识 |
| 暂停 / 静音 | P、Esc / M | 右上角控件 |

## 开发与发布

独立 Vue + TypeScript + Vite + Three.js + Rapier 项目。需要 Node.js 22.18+、pnpm 11.23 和支持 WebGL 2、WebAssembly 的浏览器。TypeScript 7 检查游戏逻辑，`tools` 单独隔离 Vue 模板检查所需的 TypeScript 6。

```sh
pnpm install --frozen-lockfile
pnpm dev
pnpm test
pnpm build
pnpm exec playwright install --with-deps chromium
pnpm smoke
```

`pnpm smoke` 使用生产构建，验证桌面与手机横竖屏的画布、破拆、回收、暂停与重开；截图保存在 `test-results/`。`pnpm deploy` 发布到 `origin` 的 `gh-pages` 分支，GitHub Pages 从该分支的根目录部署。

## 画质

右上角在自动、4K、流畅之间切换。自动档按设备像素密度和帧率调节，触屏设备默认最多约 260 万像素；4K 档在显卡限制内按画面比例适配 3840×2160（竖屏反转），低分辨率屏幕采用超采样；流畅档最多约 120 万像素。鼠标悬停可查看实际绘制尺寸。`node tests/display.mjs` 检查 WebGL 缓冲区、画面和手机选关。

立面与前景贴图由提供的 `game2.gif` 分层、使用 Real-ESRGAN 离线增强。4K 指实时场景的渲染尺寸，不代表 GIF 原有细节达到 4K。车辆、树冠、橱窗、招牌和路面在本地渲染，每关纪录、画质及静音设置保存在本机。
