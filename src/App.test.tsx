import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from './App'

describe('App launch screen', () => {
  beforeEach(() => {
    Object.defineProperty(window, 'isSecureContext', { value: true, configurable: true })
    Object.defineProperty(navigator, 'mediaDevices', {
      value: { getUserMedia: vi.fn() },
      configurable: true,
    })
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({} as WebGL2RenderingContext)
  })

  it('explains local camera processing', () => {
    render(<App />)
    expect(screen.getByRole('heading', { name: 'AI Portal Camera' })).toBeInTheDocument()
    expect(screen.getByText(/画面不会上传/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '启动摄像头' })).toBeEnabled()
  })
})
