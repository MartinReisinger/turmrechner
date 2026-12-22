import type { App } from 'vue'

const productionOrigin = 'https://turmrechner.com'
const umamiWebsite = '55fde8b8-78c2-4738-8a3e-456ba467cd99'
// This public client key grants permission to submit events only.
const glitchTipEndpoint =
  'https://glitchtip.martindev.at/api/9/envelope/?sentry_version=7&sentry_key=10cd5ee75e844a75b9fecb9b6fe02eda'
const errorTypes = new Set([
  'TypeError',
  'RangeError',
  'SyntaxError',
  'ReferenceError',
  'NetworkError',
  'QuotaExceededError',
])
const appFrame = /https:\/\/turmrechner\.com\/assets\/([\w-]+\.js):(\d+):(\d+)(?=\)?$)/gm

type Screen = 'onboarding' | 'game' | 'settings' | 'history' | 'achievements' | 'privacy' | 'imprint'
type ErrorArea = 'vue' | 'browser' | 'promise'

let errorMinute = -1
let errorsSent = 0

function enabled() {
  const browser = navigator as Navigator & { globalPrivacyControl?: boolean }
  return (
    location.origin === productionOrigin &&
    browser.doNotTrack !== '1' &&
    !browser.globalPrivacyControl &&
    browser.onLine
  )
}

function post(url: string, body: string, contentType: string) {
  void fetch(url, {
    method: 'POST',
    body,
    headers: { 'Content-Type': contentType },
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    keepalive: true,
    signal: AbortSignal.timeout?.(5000),
  }).catch(() => {})
}

export function recordScreen(screen: Screen) {
  if (!enabled()) return
  post(
    'https://umami.martindev.at/api/send',
    JSON.stringify({
      type: 'event',
      payload: { website: umamiWebsite, hostname: 'turmrechner.com', url: '/' + screen },
    }),
    'application/json',
  )
}

function reportError(error: unknown, area: ErrorArea) {
  if (!enabled()) return
  const now = Date.now()
  const minute = Math.floor(now / 60000)
  if (minute !== errorMinute) {
    errorMinute = minute
    errorsSent = 0
  }
  if (errorsSent >= 10) return
  errorsSent++

  const type = error instanceof Error && errorTypes.has(error.name) ? error.name : 'Error'
  const frames = []
  if (error instanceof Error && typeof error.stack === 'string') {
    for (const match of error.stack.matchAll(appFrame)) {
      frames.push({ filename: match[1], lineno: Number(match[2]), colno: Number(match[3]), in_app: true })
      if (frames.length === 10) break
    }
  }

  const eventId = crypto.randomUUID().replaceAll('-', '')
  const event = {
    event_id: eventId,
    timestamp: now / 1000,
    environment: 'production',
    platform: 'javascript',
    level: 'error',
    tags: { area },
    exception: { values: [{ type, value: area, stacktrace: { frames: frames.reverse() } }] },
  }
  const envelope = [{ event_id: eventId }, { type: 'event' }, event].map((item) => JSON.stringify(item)).join('\n')
  post(glitchTipEndpoint, envelope, 'text/plain')
}

export function installErrorReporting(app: App) {
  if (location.origin !== productionOrigin) return
  app.config.errorHandler = (error) => {
    console.error(error)
    reportError(error, 'vue')
  }
  window.addEventListener('error', (event) => reportError(event.error, 'browser'))
  window.addEventListener('unhandledrejection', (event) => reportError(event.reason, 'promise'))
}
