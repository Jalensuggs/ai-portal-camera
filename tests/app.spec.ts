import { expect, test } from '@playwright/test'

test('launch page explains privacy and browser processing', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'AI Portal Camera' })).toBeVisible()
  await expect(page.getByText(/画面不会上传/)).toBeVisible()
})

test('compiles the complete WebGL2 rendering pipeline', async ({ page }) => {
  await page.goto('/')
  const result = await page.evaluate(async () => {
    try {
      const { WebGLRenderer } = await import('/src/renderer/WebGLRenderer.ts')
      const renderer = new WebGLRenderer(document.createElement('canvas'))
      renderer.dispose()
      return 'ok'
    } catch (error) {
      return error instanceof Error ? error.message : String(error)
    }
  })
  expect(result).toBe('ok')
})

test('shows unsupported browser guidance without camera APIs', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'mediaDevices', { value: undefined, configurable: true })
  })
  await page.goto('/')
  await expect(page.getByRole('alert')).toContainText('需要 HTTPS')
  await expect(page.getByRole('button', { name: '启动摄像头' })).toBeDisabled()
})

test('shows actionable permission denial instructions', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'mediaDevices', {
      value: {
        getUserMedia: () => Promise.reject(new DOMException('Permission denied', 'NotAllowedError')),
      },
      configurable: true,
    })
  })
  await page.goto('/')
  await page.getByRole('button', { name: '启动摄像头' }).click()
  await expect(page.getByRole('heading', { name: '无法打开摄像头' })).toBeVisible()
  await expect(page.getByRole('alert')).toContainText('权限被拒绝')
})

test.describe('camera controls with mocked pending camera', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'mediaDevices', {
        value: { getUserMedia: () => new Promise(() => undefined) },
        configurable: true,
      })
      Object.defineProperty(HTMLElement.prototype, 'requestFullscreen', {
        configurable: true,
        value: async function () {
          ;(window as typeof window & { __fullscreenRequested?: boolean }).__fullscreenRequested = true
        },
      })
    })
    await page.goto('/')
    await page.getByRole('button', { name: '启动摄像头' }).click()
  })

  test('selects all six filters', async ({ page }) => {
    const selector = page.getByLabel('滤镜选择器')
    await expect(selector.getByRole('button')).toHaveCount(6)
    await selector.getByRole('button', { name: 'Thermal' }).click()
    await expect(selector.getByRole('button', { name: 'Thermal' })).toHaveAttribute('aria-pressed', 'true')
  })

  test('exposes screenshot, fullscreen and development debug controls', async ({ page }) => {
    await expect(page.getByRole('button', { name: '截图' })).toBeVisible()
    await page.getByRole('button', { name: '全屏' }).click()
    await expect.poll(() => page.evaluate(() => Boolean((window as typeof window & { __fullscreenRequested?: boolean }).__fullscreenRequested))).toBe(true)
    await page.getByRole('button', { name: 'Debug Panel 开关' }).click()
    await expect(page.getByText('RUNTIME')).toBeVisible()
  })
})

test('five-minute camera and WebGL stability run', async ({ page }) => {
  test.skip(process.env.STRESS !== '1', 'Run explicitly with STRESS=1')
  test.setTimeout(390_000)
  const pageErrors: string[] = []
  page.on('pageerror', (error) => pageErrors.push(error.message))
  await page.goto('/')
  await page.getByRole('button', { name: '启动摄像头' }).click()
  await expect(page.getByText('正在初始化本地手部追踪…')).toBeHidden({ timeout: 60_000 })
  await expect(page.getByLabel('实时摄像头传送门画面')).toBeVisible()
  await page.waitForTimeout(300_000)
  await page.getByRole('button', { name: 'Liquid Portal' }).click()
  const dimensions = await page.getByLabel('实时摄像头传送门画面').evaluate(
    (canvas: HTMLCanvasElement) => ({ width: canvas.width, height: canvas.height }),
  )
  expect(dimensions.width).toBeGreaterThan(1)
  expect(dimensions.height).toBeGreaterThan(1)
  expect(pageErrors).toEqual([])
})
