# 破拆行动 · Meridian Break

[进入街区](https://awaity.github.io/meridian-break/)

在 90 秒内打开子午线酒店顶层，回收掉落的保险箱。可以直接破开目标区，也可以先移除下层支撑。每层允许相邻楼柱共同托住单个缺口。街区内车辆、碎块和保险箱使用 Rapier 刚体模拟。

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

立面、招牌与前景贴图从项目提供的 `game2.gif` 中分离。三维街区、物理模拟和音效在本地运行，最快纪录和静音设置由浏览器保存。
