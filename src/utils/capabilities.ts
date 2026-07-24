export type Capabilities = {
  camera: boolean
  webgl2: boolean
  secureContext: boolean
}

export function detectCapabilities(): Capabilities {
  const canvas = document.createElement('canvas')
  return {
    camera: Boolean(navigator.mediaDevices?.getUserMedia),
    webgl2: Boolean(canvas.getContext('webgl2')),
    secureContext: window.isSecureContext || window.location.hostname === 'localhost',
  }
}
