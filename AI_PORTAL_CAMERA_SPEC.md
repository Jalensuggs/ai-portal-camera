# AI Portal Camera：纯浏览器实时手势滤镜项目规格

## 1. 项目概述

项目名称暂定为 **AI Portal Camera**。

这是一个完全运行在浏览器中的实时互动摄像头项目。用户面对摄像头，用双手的拇指和食指围出一个动态四边形区域。网页只对该区域内的摄像头画面应用实时视觉特效，并将处理后的区域以正确的透视关系贴回原画面。

本项目不使用生成式 AI、不调用付费 API、不需要本地 AI 模型、不需要后端服务。

核心体验：

1. 用户打开网页并授权摄像头。
2. MediaPipe 同时追踪两只手。
3. 两只手的拇指和食指形成四个角点。
4. 四个角点组成一个动态四边形“传送门”。
5. WebGL 对传送门内部画面应用实时滤镜。
6. 传送门可以跟随双手移动、缩放、旋转和变形。
7. 真实手部应显示在滤镜图层前方，形成“手拿着传送门”的空间感。
8. 用户可以切换不同滤镜并截图保存。

---

## 2. 项目边界

### 必须实现

- 浏览器摄像头访问
- 前置摄像头镜像显示
- 两只手实时追踪
- 每只手 21 个关键点
- 双手动态四边形识别
- 四边形坐标平滑
- 手势状态机
- 四边形有效性校验
- 框内实时滤镜
- 透视采样与贴回
- 传送门边缘效果
- 至少 6 种明显不同的滤镜
- 截图保存
- 全屏模式
- 摄像头权限错误处理
- 基础移动端适配
- 性能和 FPS 调试信息

### 明确不做

- 不使用 OpenAI、DeepSeek、fal.ai 或其他云端 AI API
- 不运行 Stable Diffusion、FLUX 或其他生成模型
- 不需要 Python
- 不需要 Node.js 后端
- 不需要数据库
- 不需要登录注册
- 不上传或保存用户摄像头画面
- 不做多人在线协作
- 第一版不做视频录制
- 第一版不做像素级手部分割模型

---

## 3. 参考开源项目

以下项目只用于参考，不建议直接完整 fork。

### 3.1 Google MediaPipe Web Samples

仓库：

```text
google-ai-edge/mediapipe-samples-web
```

主要参考：

- Hand Landmarker 初始化
- `runningMode: "VIDEO"`
- `numHands: 2`
- 摄像头帧时间戳处理
- 左右手标签
- 21 个手部关键点
- 浏览器 WASM/GPU 推理
- Image Segmenter 后期扩展

定位：手部追踪部分以 Google 官方示例为准。

### 3.2 ShaderPipe

仓库：

```text
syanenko/ShaderPipe
```

主要参考：

- React 中集成摄像头
- MediaPipe 与渲染循环协作
- Three.js/WebGL 摄像头纹理
- GLSL Shader 效果
- 参数控制界面

优点：MediaPipe 和 GLSL 已经集成在同一项目，与本项目整体技术方向接近。

缺点：更像实验平台，没有完成双手四边形传送门，也没有完整处理透视贴图和手部遮挡。

### 3.3 glfx.js

仓库：

```text
evanw/glfx.js
```

主要参考：Pixelate、Hue/Saturation、Noise、Vignette、Swirl、Bulge/Pinch、Edge Work、Perspective 和 GLSL 滤镜算法。

使用原则：不把整个旧库作为核心依赖，只参考并重写需要的 Shader。

### 3.4 Seriously.js

仓库：

```text
brianchirls/Seriously.js
```

主要参考：视频图层合成、摄像头源、效果节点、混合节点和输出节点。

图层概念：

```text
原始摄像头层
+ 局部滤镜层
+ 真实手部前景层
+ 传送门边框和粒子层
= 最终输出
```

### 3.5 perspective.ts

仓库：

```text
adonmo/perspective.ts
```

主要参考：将矩形图像绘制到任意四边形、Canvas 2D 透视贴图和 TypeScript 几何实现。

使用原则：第一版可以用它快速验证四边形贴图，正式版本尽量迁移到 WebGL2 Homography Shader。

### 3.6 VFX-JS

仓库：

```text
fand/vfx-js
```

主要参考：传送门出现和关闭动画、RGB 分离、Glitch、波纹、噪声位移以及 DOM 与 WebGL 效果结合。

---

## 4. 推荐技术栈

```text
React
TypeScript
Vite
@mediapipe/tasks-vision
WebGL2
GLSL
Canvas 2D（只用于调试覆盖层或第一阶段原型）
Vitest
Playwright
```

可选：

```text
Zustand
lil-gui 或自制 Debug Panel
```

部署：GitHub Pages、Cloudflare Pages、Netlify 或 Vercel Static Hosting。项目应为纯静态站点。

---

## 5. 总体数据流

```text
摄像头
   │
   ├──────────────────────→ 原始画面层
   │
   ↓
低分辨率检测帧
   ↓
MediaPipe Hand Landmarker
   ↓
两只手的 42 个关键点
   ↓
左右手稳定排序
   ↓
选取拇指尖和食指尖
   ↓
计算动态四边形
   ↓
平滑、校验、状态判断
   ↓
从摄像头纹理采样四边形区域
   ↓
应用 WebGL Shader 滤镜
   ↓
透视贴回原始画面
   ↓
覆盖真实手部近似遮罩
   ↓
绘制传送门边框与光效
   ↓
最终 Canvas 输出
```

---

## 6. 推荐项目目录

```text
src/
├── camera/
│   ├── CameraController.ts
│   ├── cameraConstraints.ts
│   └── cameraTypes.ts
├── tracking/
│   ├── HandTracker.ts
│   ├── LandmarkMapper.ts
│   ├── PortalGestureDetector.ts
│   ├── GestureStateMachine.ts
│   ├── LandmarkSmoother.ts
│   └── trackingTypes.ts
├── geometry/
│   ├── Point.ts
│   ├── Quadrilateral.ts
│   ├── Homography.ts
│   ├── PolygonValidation.ts
│   └── CoordinateMapper.ts
├── renderer/
│   ├── WebGLRenderer.ts
│   ├── CameraTexture.ts
│   ├── Framebuffer.ts
│   ├── PortalCompositor.ts
│   ├── HandOverlayRenderer.ts
│   └── FrameLoop.ts
├── shaders/
│   ├── common/fullscreen.vert.glsl
│   ├── common/utils.glsl
│   ├── passthrough.frag.glsl
│   ├── pixel.frag.glsl
│   ├── comic.frag.glsl
│   ├── painted.frag.glsl
│   ├── glitch.frag.glsl
│   ├── thermal.frag.glsl
│   ├── liquidPortal.frag.glsl
│   └── portalEdge.frag.glsl
├── effects/
│   ├── EffectRegistry.ts
│   ├── effectTypes.ts
│   └── effectPresets.ts
├── hooks/
├── components/
├── store/
├── utils/
├── App.tsx
├── main.tsx
└── styles.css
```

---

## 7. 摄像头要求

使用 `navigator.mediaDevices.getUserMedia()`。

建议约束：

```ts
{
  video: {
    facingMode: "user",
    width: { ideal: 1280 },
    height: { ideal: 720 },
    frameRate: { ideal: 30, max: 60 }
  },
  audio: false
}
```

要求：

- 摄像头 Video 元素可以隐藏，仅作为纹理源
- 显示结果统一输出到 Canvas
- 前置摄像头画面应镜像
- MediaPipe 坐标和最终画面坐标必须保持一致
- 页面切到后台时暂停检测或降低资源使用
- 页面关闭时主动停止所有 MediaStreamTrack
- 用户拒绝权限时显示明确操作说明

---

## 8. MediaPipe Hand Landmarker

建议配置：

```ts
{
  runningMode: "VIDEO",
  numHands: 2,
  minHandDetectionConfidence: 0.6,
  minHandPresenceConfidence: 0.6,
  minTrackingConfidence: 0.6
}
```

每只手重点使用以下关键点：

```text
0  手腕
4  拇指尖
5  食指根部
8  食指尖
9  中指根部
17 小指根部
```

不要完全依赖 MediaPipe 返回的 Left/Right 标签。前置摄像头镜像后，左右手标签和屏幕左右可能不一致。

更稳定的方法：

1. 计算每只手的掌心中心。
2. 按屏幕 x 坐标排序。
3. 屏幕左侧的手视为 `leftScreenHand`。
4. 屏幕右侧的手视为 `rightScreenHand`。
5. handedness 标签仅作为辅助信息。

掌心中心可由 `0, 5, 9, 13, 17` 五个点平均获得。

---

## 9. 双手四边形算法

### 9.1 四个角点

推荐初始映射：

```text
屏幕左侧手：
食指尖 landmark 8  → 左上角
拇指尖 landmark 4  → 左下角

屏幕右侧手：
食指尖 landmark 8  → 右上角
拇指尖 landmark 4  → 右下角
```

必须根据 y 坐标进行二次校正：同一只手中较上方的点作为上角，较下方的点作为下角，以处理手腕旋转。

四边形点顺序固定为：

```text
topLeft
topRight
bottomRight
bottomLeft
```

### 9.2 有效性校验

只有满足以下条件时才进入 ACTIVE：

- 检测到两只手
- 两只手置信度达标
- 四边形面积大于最小阈值
- 四边形面积小于画面面积合理上限
- 四边形边没有自相交
- 上边、下边、左边、右边长度不能过短
- 宽高比在合理区间
- 两只手掌中心距离达到最小值
- 连续稳定多帧

建议初始阈值：

```text
最小面积：画面面积的 3%
最大面积：画面面积的 80%
稳定帧数：6–10 帧
丢失宽限：250–400ms
```

所有阈值集中配置，不要散落硬编码。

---

## 10. 手势状态机

状态：

```text
IDLE
CANDIDATE
ACTIVE
GRACE_PERIOD
```

逻辑：

```text
IDLE
  └─ 检测到有效双手四边形 → CANDIDATE

CANDIDATE
  ├─ 连续稳定达到阈值 → ACTIVE
  └─ 条件失效 → IDLE

ACTIVE
  ├─ 持续有效 → ACTIVE
  └─ 暂时丢失 → GRACE_PERIOD

GRACE_PERIOD
  ├─ 宽限时间内恢复 → ACTIVE
  └─ 超过宽限时间 → IDLE
```

要求：

- 状态切换必须可测试
- 不允许因为丢失一帧就关闭效果
- CANDIDATE 显示弱提示边框
- ACTIVE 显示完整滤镜
- GRACE_PERIOD 保持上一帧四边形并缓慢淡出

---

## 11. 坐标平滑

第一版可以使用 EMA：

```ts
smoothed = current * alpha + previous * (1 - alpha)
```

建议 `alpha = 0.25–0.45`。

正式版本推荐实现 One Euro Filter：

- 手快速移动时减少平滑，保证响应
- 手静止时增强平滑，减少抖动
- 每个顶点的 x 和 y 独立过滤
- 时间步长使用真实时间戳计算

避免过度平滑，否则传送门会明显滞后。

---

## 12. 渲染方案

### 12.1 第一阶段原型

允许使用 Canvas 2D、perspective.ts 和简单滤镜验证：

- 双手四边形
- 镜像坐标
- 透视贴图
- 几何逻辑

### 12.2 最终方案

使用一个统一的 WebGL2 Canvas。

建议渲染 Pass：

```text
Pass 1：摄像头纹理更新
Pass 2：渲染原始摄像头全屏背景
Pass 3：根据 Homography 采样四边形区域
Pass 4：对采样区域应用当前滤镜
Pass 5：将滤镜结果贴回目标四边形
Pass 6：绘制手部前景近似遮罩
Pass 7：绘制传送门边缘、光晕、噪声和 UI
```

禁止每帧执行：

- 全画面 `getImageData()`
- Base64 转换
- 创建新 Canvas
- 创建新 WebGL Texture
- 大量临时数组
- CPU 逐像素处理

主要画面处理保持在 GPU：

```text
HTMLVideoElement
→ WebGL Texture
→ Framebuffer
→ Shader
→ Screen
```

---

## 13. Homography 与透视变换

目标：

- 从摄像头纹理中的动态四边形采样
- 映射到标准矩形坐标
- 应用滤镜
- 再映射回原四边形区域

标准化坐标：

```text
(0,0) ───── (1,0)
  │           │
  │           │
(0,1) ───── (1,1)
```

实现要求：

- Homography 计算函数独立
- 提供奇异矩阵和无效四边形保护
- 输入点顺序固定
- 单元测试覆盖轴对齐矩形、旋转矩形、梯形、镜像坐标、极小面积和自相交四边形

如果 WebGL Homography 暂时困难，可以先用 perspective.ts 跑通，再迁移。

---

## 14. 首批滤镜

至少实现以下 6 种。

### Comic

- Sobel 边缘检测
- 颜色量化
- 对比度增强
- 饱和度调整
- 可选网点纹理

### Painted

- Kuwahara Filter 或近似油画平滑
- 色块增强
- 细节压缩
- 画布噪声
- 轻微色彩偏移

### Pixel World

- 降低 UV 采样分辨率
- Nearest Neighbor
- 调色板限制
- 可选扫描线

### Cyber Glitch

- RGB 通道错位
- 横向扫描扰动
- 随机噪声块
- 高饱和度
- 时间动画

### Thermal

- 灰度亮度计算
- 热力色带映射
- 轮廓增强
- 边缘发光

### Liquid Portal

- UV 波纹
- 噪声位移
- 色散
- 边缘折射
- 时间动画

---

## 15. Effect Registry

统一结构：

```ts
type EffectDefinition = {
  id: string
  name: string
  fragmentShader: string
  defaultUniforms: Record<string, number | number[]>
  qualityLevel?: "low" | "medium" | "high"
}
```

要求：

- UI 不直接依赖具体 Shader 文件
- 新增滤镜只需注册定义
- 支持 150–300ms 切换过渡
- 保留当前滤镜参数
- 调试模式允许实时调参数

---

## 16. 手部前景遮挡

目标图层顺序：

```text
最上层：真实手部
中间层：滤镜传送门
最下层：原始摄像头
```

MVP 方案：根据关键点构造每只手粗略多边形。

建议外轮廓点：

```text
0, 1, 2, 3, 4, 8, 12, 16, 20, 19, 18, 17
```

处理：

- 根据关键点生成多边形
- 对轮廓适度膨胀
- 边缘羽化
- 从原摄像头纹理重新采样并覆盖到最上层

允许首版只保证手掌和主要手指区域大致正确。像素级 Image Segmenter 属于后期增强。

---

## 17. 传送门边缘效果

ACTIVE 时绘制：

- 四边形发光边框
- 轻微噪声抖动
- 角点粒子
- 流动线条
- 边缘色散
- 内外羽化

CANDIDATE 时边框透明度较低，可显示四个角点，不显示完整滤镜。

进入 ACTIVE：150–250ms 展开或亮起动画。

退出 ACTIVE：200–350ms 收缩、熄灭或淡出。

优先统一在 Canvas/WebGL 中绘制，不使用大量跟随角点的 DOM 元素。

---

## 18. UI 设计

### 初始权限页

- 项目名称
- 简短说明
- “启动摄像头”按钮
- 隐私说明：摄像头画面不会上传
- 浏览器支持提示

### 主界面

- 全屏摄像头 Canvas
- 底部或侧边滤镜选择器
- 截图按钮
- 全屏按钮
- 摄像头切换按钮，移动端可选
- Debug 开关，仅开发环境显示

### 状态提示

```text
请举起双手
用拇指和食指围出一个区域
保持手势稳定
Portal Active
未检测到两只手
```

---

## 19. 性能要求

目标桌面性能：

```text
最终 Canvas：30–60 FPS
WebGL 渲染：尽量 60 FPS
MediaPipe 检测：20–30 FPS
```

检测和渲染必须分离：

```text
渲染循环：requestAnimationFrame 持续运行
检测循环：独立按时间间隔运行并更新最近一次关键点
```

性能策略：

- MediaPipe 检测分辨率约 640×360
- 输出 Canvas 可为 1280×720
- `devicePixelRatio` 上限建议 2
- 低性能设备自动降低输出分辨率
- Painted 等重滤镜支持降低采样精度
- 页面隐藏时暂停检测和渲染
- 复用 Texture、Framebuffer、TypedArray
- 开发环境显示 render FPS、tracking FPS、tracking latency、状态、WebGL renderer 和输出分辨率

---

## 20. 兼容性

优先支持：

1. Chrome macOS
2. Safari macOS
3. Chrome Android
4. Safari iPhone

降级策略：

- 不支持 WebGL2：显示提示或降级为 Canvas 2D 基础 Pixelate
- 摄像头权限拒绝：提供重新授权说明
- 只检测到一只手：不启动 Portal
- 移动设备掉帧：降低检测和渲染分辨率
- Safari Shader 精度问题：使用兼容版本
- 横屏和竖屏都需正确映射坐标

摄像头相关功能要求 HTTPS 或 localhost。

---

## 21. 测试要求

### 单元测试

覆盖：

- 四边形面积
- 边相交检测
- 点排序
- 镜像坐标转换
- Homography 计算
- GestureStateMachine
- EMA/One Euro Filter
- 宽限时间逻辑

### E2E 测试

Playwright 覆盖：

- 首页正常显示
- 不支持摄像头时显示错误
- 权限拒绝页面
- 滤镜选择器
- 截图按钮
- 全屏按钮
- Debug Panel 开关

摄像头真实追踪可通过 mock tracking data 测试。

### 手动验收

- 两只手稳定出现时 Portal 激活
- 单手不会误触发
- 手短暂被遮挡不立即关闭
- 左右手交叉后可恢复
- 四边形旋转和缩放正确
- 滤镜区域没有明显坐标错位
- 手部尽量显示在滤镜上方
- 切换滤镜无明显卡死
- 页面运行 5 分钟无持续内存增长

---

## 22. 分阶段开发计划

### 阶段 0：项目初始化

- 创建 React + TypeScript + Vite
- 安装 MediaPipe Tasks Vision
- 配置 ESLint、Prettier、Vitest、Playwright
- 建立目录结构
- 添加错误边界和浏览器能力检测

验收：`npm run dev`、`npm run build`、`npm run test` 均成功。

### 阶段 1：摄像头和双手追踪

- 获取摄像头权限
- 视频纹理显示
- Hand Landmarker 初始化
- 检测两只手
- 绘制关键点 Debug Overlay
- 显示 tracking FPS

### 阶段 2：双手动态四边形

- 左右手按屏幕位置稳定排序
- 拇指和食指计算四个角
- 四边形点排序
- 面积和自相交检测
- EMA 平滑
- GestureStateMachine
- 状态可视化

### 阶段 3：基础透视贴图

- 从摄像头采样四边形
- 映射到标准矩形
- 应用灰度或反色
- 再贴回四边形
- 验证旋转、缩放和梯形

允许先用 Canvas 2D/perspective.ts。

### 阶段 4：WebGL2 渲染管线

- 摄像头作为 WebGL VideoTexture
- 建立 Framebuffer
- 实现 Homography Shader
- 全部主要处理留在 GPU
- 建立 Effect Registry

### 阶段 5：六种滤镜

按顺序：

1. Pixel World
2. Thermal
3. Cyber Glitch
4. Comic
5. Liquid Portal
6. Painted

### 阶段 6：手部前景和边缘视觉

- 手部近似多边形遮罩
- 真实手部覆盖
- 边缘羽化
- Portal 发光边框
- 开启和关闭动画
- 滤镜切换过渡

### 阶段 7：产品化功能

- 截图保存 PNG
- 全屏模式
- 摄像头切换
- 移动端布局
- 权限错误页面
- 不支持设备页面
- 简洁帮助提示
- 生产环境隐藏 Debug Panel

### 阶段 8：测试和优化

- 单元测试
- Playwright E2E
- Chrome/Safari 兼容
- 内存泄漏检查
- 低性能设备降级
- 运行 5–10 分钟压力测试

---

## 23. 最终验收标准

- 完全不依赖付费 API
- 完全不运行生成式 AI
- 纯静态部署可用
- 浏览器摄像头可运行
- MediaPipe 双手追踪稳定
- 手势形成动态四边形
- 四边形可移动、旋转、缩放
- 框内滤镜实时渲染
- 至少 6 种滤镜
- 手部大致位于特效上方
- 有传送门边框和进入/退出动画
- 可截图
- 可全屏
- Chrome macOS 体验稳定
- Safari macOS 基本可用
- 代码通过构建和测试
- README 包含启动、构建、部署和隐私说明

---

## 24. Cursor Code Agent 执行要求

1. 先检查现有项目目录，不要盲目覆盖已有文件。
2. 如果当前目录为空，则初始化 React + TypeScript + Vite。
3. 按阶段逐步实现，不要一次堆完所有滤镜。
4. 每完成一个阶段都运行 TypeScript 检查、测试和生产构建。
5. 不添加任何付费 API、生成式 AI SDK 或后端服务。
6. 不使用 Python。
7. 不把摄像头数据发送到网络。
8. 优先使用 WebGL2，不使用 CPU 全帧逐像素处理。
9. 遇到浏览器差异时提供降级处理。
10. 所有阈值和效果参数集中配置，不要散落硬编码。
11. 为复杂几何和状态机添加单元测试。
12. 保持模块职责单一，避免把所有逻辑写在 `App.tsx`。
13. 保证 `npm run build` 最终成功。
14. README 必须说明完全本地浏览器处理、摄像头画面不会上传、推荐浏览器、使用方法、开发和部署命令。

---

## 25. 可直接发给 Cursor 的任务指令

```text
请根据项目根目录中的 AI_PORTAL_CAMERA_SPEC.md，完整实现 AI Portal Camera。

这是一个纯浏览器、完全免费的实时手势滤镜项目。不得使用任何生成式 AI、付费 API、Python、本地 AI 模型、数据库或后端服务。

执行方式：

1. 先阅读完整规格文件。
2. 检查当前代码库状态。
3. 按规格中的阶段 0 到阶段 8 逐步实现。
4. 每完成一个阶段都运行类型检查、测试和生产构建。
5. 不要只生成静态 UI，必须真正接入摄像头、MediaPipe 双手追踪、动态四边形、透视贴图和 WebGL 实时滤镜。
6. 不要一次性写一个超大组件，按照规格中的目录和模块职责拆分。
7. 优先确保核心交互可运行，再完善高级滤镜和视觉效果。
8. 所有关键几何算法、状态机和平滑算法都需要测试。
9. 最终保证 npm run build 成功，并更新 README。
10. 完成后总结：已实现功能、文件结构、运行命令、测试结果和尚存限制。
```

---

## 26. 开发优先级

最高优先级：

```text
摄像头
→ 两只手追踪
→ 稳定四边形
→ 正确透视贴图
→ 流畅渲染
```

第二优先级：

```text
滤镜数量
→ 手部遮挡
→ Portal 边缘动画
→ UI 美化
```

不要为了 UI 美化而延误核心交互。

本项目真正的价值是：

> 用户用双手在现实摄像头画面中打开一个可移动、可旋转、可缩放的实时视觉传送门。
