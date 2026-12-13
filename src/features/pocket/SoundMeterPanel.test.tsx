// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { SoundMeterPanel } from './SoundMeterPanel'

describe('SoundMeterPanel', () => {
  afterEach(() => cleanup())

  it('labels the live meter as dBFS, states its limits, and removes the clap-tail task', () => {
    render(<SoundMeterPanel />)
    expect(screen.getByRole('heading', { name: 'Live sound meter' })).toBeTruthy()
    expect(screen.getByText(/not calibrated dB SPL or perceived loudness/i)).toBeTruthy()
    expect(screen.getByText(/audio is analyzed live, not recorded/i)).toBeTruthy()
    expect(screen.queryByText(/clap/i)).toBeNull()
  })

  it('requests microphone access only after a tap and explains a denied request', async () => {
    const mediaDevicesDescriptor = Object.getOwnPropertyDescriptor(navigator, 'mediaDevices')
    const secureContextDescriptor = Object.getOwnPropertyDescriptor(window, 'isSecureContext')
    const audioContextDescriptor = Object.getOwnPropertyDescriptor(window, 'AudioContext')
    const originalWindowAudioContext = window.AudioContext
    const getUserMedia = vi.fn().mockRejectedValue(new DOMException('Permission denied', 'NotAllowedError'))
    Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia } })
    Object.defineProperty(window, 'isSecureContext', { configurable: true, value: true })
    Object.defineProperty(window, 'AudioContext', { configurable: true, value: originalWindowAudioContext ?? class FakeAudioContext {} })

    try {
      render(<SoundMeterPanel />)
      expect(getUserMedia).not.toHaveBeenCalled()
      fireEvent.click(screen.getByRole('button', { name: /start sound meter/i }))
      const alert = await screen.findByRole('alert')
      expect(alert.textContent).toMatch(/microphone permission was denied/i)
      expect(getUserMedia).toHaveBeenCalledTimes(1)
      expect(getUserMedia).toHaveBeenCalledWith({ audio: true, video: false })
    } finally {
      if (mediaDevicesDescriptor) Object.defineProperty(navigator, 'mediaDevices', mediaDevicesDescriptor)
      else Reflect.deleteProperty(navigator, 'mediaDevices')
      if (secureContextDescriptor) Object.defineProperty(window, 'isSecureContext', secureContextDescriptor)
      else Reflect.deleteProperty(window, 'isSecureContext')
      if (audioContextDescriptor) Object.defineProperty(window, 'AudioContext', audioContextDescriptor)
      else Reflect.deleteProperty(window, 'AudioContext')
    }
  })

  it('stops a late microphone stream if the page is hidden while permission is pending', async () => {
    const mediaDevicesDescriptor = Object.getOwnPropertyDescriptor(navigator, 'mediaDevices')
    const secureContextDescriptor = Object.getOwnPropertyDescriptor(window, 'isSecureContext')
    const audioContextDescriptor = Object.getOwnPropertyDescriptor(window, 'AudioContext')
    const hiddenDescriptor = Object.getOwnPropertyDescriptor(document, 'hidden')
    let resolveStream!: (stream: MediaStream) => void
    const getUserMedia = vi.fn(() => new Promise<MediaStream>((resolve) => { resolveStream = resolve }))
    Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia } })
    Object.defineProperty(window, 'isSecureContext', { configurable: true, value: true })
    Object.defineProperty(window, 'AudioContext', { configurable: true, value: class FakeAudioContext {} })

    try {
      render(<SoundMeterPanel />)
      fireEvent.click(screen.getByRole('button', { name: /start sound meter/i }))
      expect(getUserMedia).toHaveBeenCalledTimes(1)

      Object.defineProperty(document, 'hidden', { configurable: true, value: true })
      fireEvent(document, new Event('visibilitychange'))
      Object.defineProperty(document, 'hidden', { configurable: true, value: false })

      const track = { stop: vi.fn() }
      await act(async () => {
        resolveStream({ getTracks: () => [track] } as unknown as MediaStream)
        await Promise.resolve()
      })
      expect(track.stop).toHaveBeenCalledTimes(1)
      expect(screen.getAllByRole('status').some((node) => /mic stopped when the page was hidden/i.test(node.textContent ?? ''))).toBe(true)
    } finally {
      if (mediaDevicesDescriptor) Object.defineProperty(navigator, 'mediaDevices', mediaDevicesDescriptor)
      else Reflect.deleteProperty(navigator, 'mediaDevices')
      if (secureContextDescriptor) Object.defineProperty(window, 'isSecureContext', secureContextDescriptor)
      else Reflect.deleteProperty(window, 'isSecureContext')
      if (audioContextDescriptor) Object.defineProperty(window, 'AudioContext', audioContextDescriptor)
      else Reflect.deleteProperty(window, 'AudioContext')
      if (hiddenDescriptor) Object.defineProperty(document, 'hidden', hiddenDescriptor)
      else Reflect.deleteProperty(document, 'hidden')
    }
  })

  it('closes a pending audio context and stream when the panel unmounts during resume', async () => {
    const mediaDevicesDescriptor = Object.getOwnPropertyDescriptor(navigator, 'mediaDevices')
    const secureContextDescriptor = Object.getOwnPropertyDescriptor(window, 'isSecureContext')
    const audioContextDescriptor = Object.getOwnPropertyDescriptor(window, 'AudioContext')
    let resolveResume!: () => void
    const contexts: Array<FakeAudioContext> = []
    class FakeAudioContext {
      state: AudioContextState = 'suspended'
      resume = vi.fn(() => new Promise<void>((resolve) => { resolveResume = resolve }))
      close = vi.fn(async () => { this.state = 'closed' })
      constructor() { contexts.push(this) }
    }
    const track = { stop: vi.fn() }
    const stream = { getTracks: () => [track] } as unknown as MediaStream
    const getUserMedia = vi.fn().mockResolvedValue(stream)
    Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia } })
    Object.defineProperty(window, 'isSecureContext', { configurable: true, value: true })
    Object.defineProperty(window, 'AudioContext', { configurable: true, value: FakeAudioContext })

    try {
      const view = render(<SoundMeterPanel />)
      fireEvent.click(screen.getByRole('button', { name: /start sound meter/i }))
      await waitFor(() => expect(contexts[0]?.resume).toHaveBeenCalledTimes(1))
      view.unmount()
      expect(track.stop).toHaveBeenCalled()
      expect(contexts[0]?.close).toHaveBeenCalledTimes(1)
      await act(async () => {
        resolveResume()
        await Promise.resolve()
      })
    } finally {
      if (mediaDevicesDescriptor) Object.defineProperty(navigator, 'mediaDevices', mediaDevicesDescriptor)
      else Reflect.deleteProperty(navigator, 'mediaDevices')
      if (secureContextDescriptor) Object.defineProperty(window, 'isSecureContext', secureContextDescriptor)
      else Reflect.deleteProperty(window, 'isSecureContext')
      if (audioContextDescriptor) Object.defineProperty(window, 'AudioContext', audioContextDescriptor)
      else Reflect.deleteProperty(window, 'AudioContext')
    }
  })

  it('stops a late microphone stream when the panel unmounts', async () => {
    const mediaDevicesDescriptor = Object.getOwnPropertyDescriptor(navigator, 'mediaDevices')
    const secureContextDescriptor = Object.getOwnPropertyDescriptor(window, 'isSecureContext')
    const audioContextDescriptor = Object.getOwnPropertyDescriptor(window, 'AudioContext')
    let resolveStream!: (stream: MediaStream) => void
    const getUserMedia = vi.fn(() => new Promise<MediaStream>((resolve) => { resolveStream = resolve }))
    Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia } })
    Object.defineProperty(window, 'isSecureContext', { configurable: true, value: true })
    Object.defineProperty(window, 'AudioContext', { configurable: true, value: class FakeAudioContext {} })

    try {
      const view = render(<SoundMeterPanel />)
      fireEvent.click(screen.getByRole('button', { name: /start sound meter/i }))
      view.unmount()
      const track = { stop: vi.fn() }
      await act(async () => {
        resolveStream({ getTracks: () => [track] } as unknown as MediaStream)
        await Promise.resolve()
      })
      expect(track.stop).toHaveBeenCalledTimes(1)
    } finally {
      if (mediaDevicesDescriptor) Object.defineProperty(navigator, 'mediaDevices', mediaDevicesDescriptor)
      else Reflect.deleteProperty(navigator, 'mediaDevices')
      if (secureContextDescriptor) Object.defineProperty(window, 'isSecureContext', secureContextDescriptor)
      else Reflect.deleteProperty(window, 'isSecureContext')
      if (audioContextDescriptor) Object.defineProperty(window, 'AudioContext', audioContextDescriptor)
      else Reflect.deleteProperty(window, 'AudioContext')
    }
  })
})
