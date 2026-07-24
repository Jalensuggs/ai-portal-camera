import { describe, expect, it, vi } from 'vitest'
import { CameraController } from './CameraController'

describe('CameraController', () => {
  it('does not clear a stream installed by a newer controller', () => {
    const video = document.createElement('video')
    const stop = vi.fn()
    const ownedStream = { getTracks: () => [{ stop }] } as unknown as MediaStream
    const newerStream = { getTracks: () => [] } as unknown as MediaStream
    Object.defineProperty(video, 'srcObject', {
      value: newerStream,
      writable: true,
      configurable: true,
    })
    const controller = new CameraController(video)
    ;(controller as unknown as { stream: MediaStream | null }).stream = ownedStream

    controller.stop()

    expect(stop).toHaveBeenCalledOnce()
    expect(video.srcObject).toBe(newerStream)
  })
})
