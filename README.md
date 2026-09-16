# AI Portal Camera

**GitHub Pages 预览 →** https://jalensuggs.github.io/ai-portal-camera/

AI Portal Camera 是一个纯浏览器实时手势滤镜。两只手的拇指和食指组成动态四边形，WebGL2 只在该区域内应用透视正确的实时特效。

在线体验：<https://ai-portal-camera.vercel.app>

GitHub：<https://github.com/Jalensuggs/ai-portal-camera>

## 隐私与成本

- 摄像头画面仅在当前浏览器标签页内处理，不上传、不保存到服务器。
- 不使用生成式 AI、付费 API、后端、数据库、Python 或本地生成模型。
- 手部追踪由浏览器中的 MediaPipe Tasks Vision WASM/GPU 完成。
- 首次运行会从公共 CDN 下载 MediaPipe WASM 和官方 Hand Landmarker 模型；之后的视频帧不会发送到网络。

## 使用

1. 使用 Chrome macOS（推荐）、Safari macOS、Chrome Android 或 Safari iPhone 打开页面。
2. 页面必须部署在 HTTPS，开发时也可使用 `localhost`。
3. 点击“启动摄像头”并允许权限。
4. 举起双手，每只手用拇指和食指给出上下两个角，保持约 7 帧。
5. Portal 激活后可移动、旋转、缩放和改变梯形透视。
6. 底部可切换 Pixel World、Thermal、Cyber Glitch、Comic、Liquid Portal 和 Painted；也可截图、全屏或切换前后摄像头。

### 手势控制

- 左手中指轻碰食指：切换到上一个滤镜。
- 右手中指轻碰食指：切换到下一个滤镜。
- Portal 连续稳定 8 秒：前 5 秒保持安静，最后 3 秒显示 `3 → 2 → 1` 倒计时并自动截图。
- 滤镜手势有 250ms 冷却时间；截图后需明显移动 Portal 才会重新触发。

## 开发命令

```bash
npm install
npm run dev
npm run typecheck
npm run test
npm run test:e2e
npm run lint
npm run build
```

生产预览可运行：

```bash
npx vite preview
```

## 架构

```text
src/
├── camera/       摄像头权限、约束和生命周期
├── tracking/     MediaPipe、左右手排序、手势检测、状态机和平滑
├── geometry/     四边形、相交校验、坐标映射和 Homography
├── renderer/     VideoTexture、Framebuffer、WebGL 合成、手部前景和双循环
├── shaders/      六种滤镜、Portal 边缘与公共 GLSL
├── effects/      滤镜注册表、参数和预设
├── hooks/        React 与摄像头/追踪/渲染运行时的生命周期桥接
└── components/   启动页、摄像头 UI、Debug Overlay 和错误边界
```

渲染和检测是两个独立循环：渲染使用 `requestAnimationFrame`，MediaPipe 约每 40ms 检测一次。视频纹理、Framebuffer 和 TypedArray 会复用；每帧不执行全屏 `getImageData`、Base64 转换或 CPU 逐像素处理。

## 测试

Vitest 覆盖四边形面积、点排序、边相交、镜像坐标、Homography（矩形/旋转/梯形/镜像/奇异/自相交）、EMA、One Euro Filter、稳定帧状态、丢失宽限、滤镜手势冷却和拍照倒计时。Playwright 覆盖启动页、无摄像头支持、权限拒绝、六种滤镜、截图、全屏、WebGL Shader 编译和开发 Debug Panel。

项目另有显式启用的五分钟假摄像头、MediaPipe 与 WebGL 稳定性测试；真实双手追踪、遮挡精度和多设备表现仍应在目标设备上手动验收。

## 静态部署

`npm run build` 输出 `dist/`，可直接部署到 GitHub Pages、Cloudflare Pages、Netlify、Vercel Static Hosting 或其他 HTTPS 静态主机。应用没有服务端路由，也不需要环境变量。

## 已知限制

- 手部前景使用关键点构成的近似多边形，不是像素级分割；快速交叉或复杂遮挡时边缘可能不完整。
- MediaPipe 模型首次加载依赖网络。若需要完全离线部署，可将官方 WASM 和 `.task` 模型作为静态资源托管并修改对应 URL。
- 移动端会将内部输出宽度限制为 960px；重型 Painted 滤镜会降低采样质量。
- 浏览器自动化无法代替真实摄像头、Chrome/Safari 五分钟压力和多设备手势验收。
