# tiantian_holder

天天基金持仓总览，依赖本地 `ttskill` CLI 拉取数据。前端 React + Vite，后端 Express。

## 目录结构

```
src/                # 服务端可测试模块（app/runner/ranks）
server.js           # 生产入口：组装 createApp + 真实 ttskill runner
client/             # React 前端
tests/unit/         # 服务端单元测试 (Vitest + supertest)
tests/e2e/          # Playwright E2E + 注入伪 ttskill 的测试服务器
client/src/**.test.* # 前端单元测试 (Vitest + RTL + jsdom)
```

## 命令

| 任务 | 命令 |
| --- | --- |
| 启动生产服务 | `npm start` |
| 启动前端 dev | `npm run dev:client` |
| 构建前端 | `npm run build:client` |
| 服务端单元测试 | `npm test` |
| 服务端测试 watch | `npm run test:watch` |
| 前端单元测试 | `npm run test:client` |
| E2E 测试 | `npm run test:e2e` |
| 全部测试 | `npm run test:all` |

首次运行 E2E 前需要安装浏览器：`npx playwright install chromium`。

## TDD 流程

本项目采用 TDD（测试驱动开发）：

1. **红** — 先写一个失败的测试。新功能或修复 bug 都从这一步开始。
   - 服务端逻辑：放进 `tests/unit/`，文件名 `*.test.js`。
   - 前端组件/Hook/工具：放在 `client/src/` 旁边，文件名 `*.test.{js,jsx}`。
   - 端到端用户流程：放进 `tests/e2e/*.spec.js`。
2. **绿** — 写最少的代码让测试通过。
3. **重构** — 在测试守护下清理实现。

### 关键设计

- `src/app.js` 导出 `createApp({ runTtskill, cacheFile, recommendCacheFile, ... })`，在测试里可注入伪 runner。
- `src/ttskill.js` 暴露 `createTtskillRunner({ spawnFn })`，便于 mock 子进程。
- `src/ranks.js` 是纯函数，便于直接单元测试。
- `src/recommend.js` 拉取近1周/近1月/近3月/近6月/近1年同类排名靠前的基金，写入 `recommend.cache.json`，提供 `GET /api/recommend`（带过期标记的缓存读取）和 `POST /api/recommend/sync`（流式同步）。
- E2E 通过 `tests/e2e/server.js` 启动和生产相同的 app，但替换 `runTtskill` 为读取 `tests/e2e/fixtures/*.json` 的伪函数，避免依赖外部 CLI。

### 添加新测试

服务端：

```js
// tests/unit/foo.test.js
import { describe, it, expect, vi } from 'vitest';
// import 你的模块
```

前端：

```jsx
// client/src/components/Foo.test.jsx
import { render, screen } from '@testing-library/react';
import Foo from './Foo';
```

E2E：

```js
// tests/e2e/foo.spec.js
import { test, expect } from '@playwright/test';
test('...', async ({ page }) => { ... });
```

## CI 建议

```bash
npm ci && (cd client && npm ci) && npm run test:all
```
