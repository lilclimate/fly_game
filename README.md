# 云间漫游

面向电脑浏览器的 3D 自由飞行试玩版。需求见 [PRD](flight-game-prd.md)，实现范围和限制见 [变更记录](changelog.md)。

## 开始

建议使用 Node.js 20 和 Yarn 1。首次运行执行 `yarn install --frozen-lockfile`，再执行 `yarn dev`。用支持 WebGL 2 的桌面浏览器打开终端显示的本机地址。

选择飞机后可直接从镜湖上空出发。第一次尝试地面起飞时，按住 W，待出现提示再按 ↑。降落时先用 S 减速至最高速度的一半，选择没有树木或房屋的平地，轻点 ↓ 缓降。

| 按键 | 作用 |
| --- | --- |
| W / S，A / D，↑ / ↓ | 加减速、转向、爬升或俯冲 |
| 鼠标拖动、滚轮、V | 环顾、缩放、切换驾驶舱 |
| B、R | 停稳后驻车或解除、回到安全空域 |
| M、N、H | 世界地图、小地图、飞行信息 |
| P、空格 | 进入或退出摄影、拍照或按提示接管 |
| L、G、Esc | 日志、相册、暂停或返回上一级 |

浏览器数据按站点和端口分别保存。换浏览器或切换开发和生产预览前，可在游戏设置中导出备份。仅主菜单允许恢复和清理。覆盖前备份保留最近一次，可从数据管理导出。

## 验证

- `yarn test` 运行飞行和存储规则测试。
- 首次运行浏览器测试前用 `yarn playwright install chromium` 安装浏览器。开发服务启动后执行 `yarn e2e`，截图位于 `output/new/`。
- `yarn build` 输出到 `dist/`。执行 `yarn preview --host 127.0.0.1`，再从另一终端运行 `URL=http://127.0.0.1:4173 OFFLINE=1 yarn e2e` 验证离线重载。首次打开需联网或能访问本地服务，等待缓存安装后才能离线使用。

## 代码入口

- [主循环和页面切换](src/main.js)
- [飞行与地形规则](src/game/flight.js)
- [场景和镜头](src/render/view.js)、[飞机模型](src/render/model.js)、[景观](src/render/world.js)、[动态元素](src/render/life.js)
- [地标](src/world/places.json)、[本地数据](src/storage/data.js)
