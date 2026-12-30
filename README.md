# Motion 曲线对照

用同样的小球、距离和时长对比截图中的 9 种运动曲线，解释什么时候用哪一种。

线上地址：https://zhuzhusang.github.io/motion-curves/

## 打开

需要 Node.js 22 或更新版本，无需安装依赖。

```sh
cd motion-curves
npm start
```

打开 http://localhost:4176 。`npm run build` 生成可部署的静态网站 `dist/`，`npm test` 验证曲线计算。

## 使用

- 点击「同时播放」观察 9 个小球；播放一次后停在终点。
- 暂停或拖动时间，比较同一时刻的进度；调整时长放慢观察。
- 点选曲线名称，查看大图、加速与停下的特点、适用场景和常用时长。
- 选择 Custom bezier，可拖动控制点、用方向键调整，或直接输入数值。修改时暂停在 50% 时间，方便对比。
- 复制 CSS 使用当前曲线和时长。
- 页面不自动播放；支持键盘和触屏。系统启用减少动态效果时提示使用时间滑块，仍可主动播放用于学习。

## 曲线与参数

Hold 对应 `steps(1, end)`；其余同名预设采用常见 CSS Bézier 写法，参数在页面上公开显示。Custom 初始值与截图一致：`0.5, 0, 0.5, 1`。需要精确匹配 Motion 时，将面板实际参数填入 Custom。

横轴是归一化时间，纵轴是运动进度。代码先求解 `x(u) = time`，再计算 `y(u)`；Bezier 参数 `u` 不直接作为时间。Back 允许进度低于 0 或高于 1，运动位置保留回拉和过冲。

`easing.js` 为独立计算模块，`presets.js` 保存场景讲解与参数，`app.js` 协调一条时间轴、图表与控制点。字体素材保存在本地并附授权文件。

## 部署

GitHub Pages 从 `main` 分支根目录发布，`.nojekyll` 让 HTML、CSS、JavaScript 模块和字体按静态文件提供。更新源代码并推送 `main` 后，Pages 会重新发布。
