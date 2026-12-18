window.__ModuleLoader__.load({
  id: 'dsh-api-balance-bar',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useCallback, useEffect, useRef, useState, useSyncExternalStore } = React

    const ENDPOINT = '/api/dsh-api-balance-bar/balance'
    const SOUND_ENDPOINT = '/api/dsh-api-balance-bar/completion-sound.wav'
    const SETTINGS_NAMESPACE = 'api-balance-bar'
    const CONTEXT_PANEL = 'dsh-context'
    const DSH_CONTEXT_URL = 'https://github.com/bowenliang123/dsh-context'
    const STATE_POLL_MS = 2_000
    const FALLBACK_REFRESH_MS = 60_000

    const zh = {
      label: 'API 余额：',
      total: '总额',
      granted: '赠送',
      toppedUp: '充值',
      loading: '正在获取余额…',
      refreshing: '正在刷新…',
      updated: '更新于',
      stale: '更新失败，显示上次结果',
      serviceUnavailable: '无法连接余额服务',
      apiUnavailable: '余额不足，无法调用 API',
      unconfigured: '未配置官方 API Key',
      unsupported: '仅支持 DeepSeek 官方 API',
      errorGeneric: '余额获取失败',
      invalidCredential: 'API Key 无效',
      unauthorized: 'API Key 无效或无权查询',
      timeout: '查询超时',
      invalidResponse: '余额接口返回异常',
      httpError: '余额接口请求失败',
      networkError: '网络错误',
      authError: '凭证读取失败',
      unknownError: '未知错误',
      openContext: '打开 dsh-context · 上下文洞察',
      contextHint: '上下文洞察',
      backToSession: '返回会话',
      backToSessionTitle: '返回刚才的会话',
      retry: '刷新余额',
      completionSoundTitle: '会话完成提示音',
      completionSoundDescription: '会话运行结束后播放一段三音提示音，开启时会试听。',
      completionSoundSaveFailed: '保存失败，请重试。',
      completionSoundUnavailable: '设置服务当前不可用。',
      completionSoundReadOnly: '当前配置不可修改。',
      contextMissingTitle: '需要安装 dsh-context 插件',
      contextMissingDescription: '余额栏的「上下文洞察」入口由 dsh-context 提供，当前未检测到它已安装或已启用。',
      contextMissingAddress: '插件地址：',
      contextMissingHint: '请在 DSH 的插件页面安装并启用 dsh-context，或访问上面的地址了解安装方式，然后再次点击余额栏。',
      close: '关闭',
    }

    const en = {
      label: 'API balance: ',
      total: 'Total',
      granted: 'Granted',
      toppedUp: 'Topped up',
      loading: 'Fetching balance…',
      refreshing: 'Refreshing…',
      updated: 'Updated',
      stale: 'Refresh failed; showing previous result',
      serviceUnavailable: 'Balance service is unreachable',
      apiUnavailable: 'Insufficient balance for API calls',
      unconfigured: 'Official API key not configured',
      unsupported: 'Only the official DeepSeek API is supported',
      errorGeneric: 'Could not fetch the balance',
      invalidCredential: 'The API key is invalid',
      unauthorized: 'The API key is invalid or not authorized',
      timeout: 'The request timed out',
      invalidResponse: 'Unexpected balance response',
      httpError: 'The balance request failed',
      networkError: 'Network error',
      authError: 'Could not read the credential',
      unknownError: 'Unknown error',
      openContext: 'Open dsh-context · Context Insights',
      contextHint: 'Context Insights',
      backToSession: 'Back to conversation',
      backToSessionTitle: 'Back to the previous conversation',
      retry: 'Refresh balance',
      completionSoundTitle: 'Session completion sound',
      completionSoundDescription: 'Play a short three-note chime when a session finishes running. Switching it on also plays a preview.',
      completionSoundSaveFailed: 'Could not save the setting. Try again.',
      completionSoundUnavailable: 'Settings are currently unavailable.',
      completionSoundReadOnly: 'This setting cannot be changed here.',
      contextMissingTitle: 'Install the dsh-context plugin',
      contextMissingDescription: 'The Context Insights link in the balance bar is provided by dsh-context. It is not installed or enabled right now.',
      contextMissingAddress: 'Plugin address: ',
      contextMissingHint: 'Install and enable dsh-context from the DSH Plugins page, or visit the address above for installation instructions, then click the balance bar again.',
      close: 'Close',
    }

    const ERROR_KEYS = {
      'no-api-key': 'unconfigured',
      'unsupported-origin': 'unsupported',
      'invalid-credential': 'invalidCredential',
      unauthorized: 'unauthorized',
      timeout: 'timeout',
      'invalid-response': 'invalidResponse',
      'http-error': 'httpError',
      'network-error': 'networkError',
      'auth-error': 'authError',
      'refresh-failed': 'errorGeneric',
      unknown: 'unknownError',
    }

    // Switch, settings-row, and dialog styling are adapted from DSH's MIT-licensed
    // ui-primitives; see THIRD_PARTY_NOTICES.md in this package.
    const CSS = `
.dsh-api-balance-root {
  flex: none;
  box-sizing: border-box;
  width: 100%;
  display: flex;
  justify-content: center;
  padding: 4px 12px 6px;
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font-family: inherit;
  font-size: 12px;
  line-height: 20px;
}
.dsh-api-balance-inner {
  box-sizing: border-box;
  width: 100%;
  max-width: 680px;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 2px 4px;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 10px;
  background: var(--dsw-alias-bg-layer-1);
}
.dsh-api-balance-context {
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  column-gap: 7px;
  row-gap: 1px;
  margin: 0;
  padding: 4px 7px;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: inherit;
  font: inherit;
  line-height: 20px;
  text-align: left;
  cursor: pointer;
}
.dsh-api-balance-context:hover {
  background: color-mix(in srgb, var(--dsw-alias-brand-primary) 8%, transparent);
}
.dsh-api-balance-context:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary);
  outline-offset: -2px;
}
.dsh-api-balance-label {
  flex: none;
  font-weight: 600;
  white-space: nowrap;
}
.dsh-api-balance-muted {
  color: var(--dsw-alias-label-secondary);
}
.dsh-api-balance-metric {
  display: inline-flex;
  align-items: baseline;
  gap: 3px;
  white-space: nowrap;
}
.dsh-api-balance-amount {
  color: var(--dsw-alias-label-primary);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.dsh-api-balance-sep {
  flex: none;
  color: var(--dsw-alias-label-secondary);
  opacity: 0.45;
}
.dsh-api-balance-warn {
  color: var(--dsw-alias-state-warn-primary);
}
.dsh-api-balance-error {
  color: var(--dsw-alias-state-error-primary);
}
.dsh-api-balance-open {
  flex: none;
  display: inline-flex;
  align-items: center;
  gap: 2px;
  margin-left: auto;
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  white-space: nowrap;
}
.dsh-api-balance-context:hover .dsh-api-balance-open {
  color: var(--dsw-alias-brand-primary);
}
.dsh-api-balance-context.is-back .dsh-api-balance-open {
  color: var(--dsw-alias-brand-primary);
  font-weight: 600;
}
.dsh-api-balance-meta {
  flex: none;
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.dsh-api-balance-meta.is-warning {
  color: var(--dsw-alias-state-warn-primary);
}
.dsh-api-balance-refresh {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  cursor: pointer;
}
.dsh-api-balance-refresh:hover:not(:disabled) {
  background: color-mix(in srgb, var(--dsw-alias-brand-primary) 8%, transparent);
  color: var(--dsw-alias-label-primary);
}
.dsh-api-balance-refresh:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary);
  outline-offset: -2px;
}
.dsh-api-balance-refresh:disabled {
  cursor: default;
  opacity: 0.55;
}
.dsh-api-balance-refresh-icon {
  display: block;
}
.dsh-api-balance-refresh.is-busy .dsh-api-balance-refresh-icon {
  animation: dsh-api-balance-spin 0.9s linear infinite;
}
.dsh-api-balance-setting-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  padding: 16px 0;
}
.dsh-api-balance-setting-copy {
  min-width: 0;
}
.dsh-api-balance-setting-title {
  font-size: 14px;
  line-height: 20px;
}
.dsh-api-balance-setting-description {
  margin-top: 4px;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 18px;
}
.dsh-api-balance-setting-error {
  margin-top: 4px;
  color: var(--dsw-alias-state-error-primary);
  font-size: 12px;
  line-height: 18px;
}
.dsh-api-balance-switch {
  box-sizing: border-box;
  position: relative;
  flex: 0 0 auto;
  width: 36px;
  height: 20px;
  padding: 2px;
  border: 0;
  border-radius: 999px;
  corner-shape: round;
  background: var(--dsw-alias-border-l3);
  cursor: pointer;
}
.dsh-api-balance-switch[aria-checked='true'] {
  background: var(--dsw-alias-brand-primary);
}
.dsh-api-balance-switch:disabled {
  cursor: default;
  opacity: 0.5;
}
.dsh-api-balance-switch:focus-visible {
  outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: 2px;
}
.dsh-api-balance-switch-thumb {
  display: block;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  corner-shape: round;
  background: var(--dsw-alias-label-primary-foreground);
  transition: transform 120ms ease;
}
.dsh-api-balance-switch[aria-checked='false'] .dsh-api-balance-switch-thumb {
  background: var(--dsw-alias-switch-thumb);
}
.dsh-api-balance-switch[aria-checked='true'] .dsh-api-balance-switch-thumb {
  transform: translateX(16px);
}
.dsh-api-balance-missing-root {
  box-sizing: border-box;
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
}
.dsh-api-balance-missing-mask {
  position: absolute;
  inset: 0;
  background: var(--dsw-alias-bg-mask-1);
  backdrop-filter: var(--dsw-mask-blur);
}
.dsh-api-balance-missing-dialog {
  box-sizing: border-box;
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  gap: 12px;
  width: min(440px, 100%);
  padding: 24px;
  border-radius: var(--dsw-radius-panel);
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-primary);
  box-shadow: var(--dsw-elevation-prominent);
}
.dsh-api-balance-missing-dialog:focus {
  outline: none;
}
.dsh-api-balance-missing-title {
  margin: 0;
  font-size: 16px;
  line-height: 24px;
  font-weight: 600;
}
.dsh-api-balance-missing-description {
  margin: 0;
  font-size: 14px;
  line-height: 22px;
}
.dsh-api-balance-missing-address {
  padding: 10px 12px;
  border-radius: 8px;
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 18px;
  overflow-wrap: anywhere;
}
.dsh-api-balance-missing-link {
  color: var(--dsw-alias-brand-primary);
  text-decoration: underline;
  text-underline-offset: 2px;
}
.dsh-api-balance-missing-link:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary);
  outline-offset: 2px;
  border-radius: 3px;
}
.dsh-api-balance-missing-hint {
  margin: 0;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 18px;
}
.dsh-api-balance-missing-actions {
  display: flex;
  justify-content: flex-end;
  margin-top: 4px;
}
.dsh-api-balance-missing-close {
  box-sizing: border-box;
  height: 32px;
  padding: 0 16px;
  border: 0;
  border-radius: var(--dsw-radius-md);
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 13px;
  cursor: pointer;
}
.dsh-api-balance-missing-close:hover {
  background: var(--dsw-alias-interactive-bg-hover);
}
.dsh-api-balance-missing-close:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary);
  outline-offset: 2px;
}
@keyframes dsh-api-balance-spin {
  to { transform: rotate(360deg); }
}
@media (max-width: 760px) {
  .dsh-api-balance-root {
    padding-left: 6px;
    padding-right: 6px;
  }
  .dsh-api-balance-meta:not(.is-warning) {
    display: none;
  }
  .dsh-api-balance-context {
    column-gap: 5px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .dsh-api-balance-refresh.is-busy .dsh-api-balance-refresh-icon {
    animation: none;
  }
}
`

    function formatAmount(amount, currency) {
      const raw = String(amount)
      const negative = raw.startsWith('-')
      const unsigned = negative ? raw.slice(1) : raw
      const parts = unsigned.split('.')
      const whole = (parts[0] || '0').replace(/^0+(?=\d)/u, '').replace(/\B(?=(\d{3})+(?!\d))/gu, ',')
      const fraction = (parts[1] || '').padEnd(2, '0')
      const symbol = currency === 'CNY' ? '¥' : currency === 'USD' ? '$' : `${currency} `
      return `${negative ? '-' : ''}${symbol}${whole}.${fraction}`
    }

    function formatClock(timestamp) {
      try {
        return new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit' }).format(new Date(timestamp))
      } catch {
        return new Date(timestamp).toLocaleTimeString()
      }
    }

    async function rpc(body, timeoutMs = 16_000) {
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), timeoutMs)
      try {
        const response = await fetch(ENDPOINT, {
          method: 'POST',
          headers: { 'content-type': 'application/json', accept: 'application/json' },
          body: JSON.stringify(body),
          cache: 'no-store',
          signal: controller.signal,
        })
        if (!response.ok) throw new Error(`balance route returned HTTP ${response.status}`)
        const payload = await response.json()
        if (!payload || payload.ok !== true || !payload.value || typeof payload.value.revision !== 'number') {
          throw new Error('balance route returned an invalid payload')
        }
        return payload.value
      } finally {
        clearTimeout(timer)
      }
    }

    function createCompletionSound() {
      let audioContext = null
      let bufferPromise = null
      let lastPlayedAt = -Infinity
      let disposed = false

      function ensureContext() {
        if (audioContext !== null) return audioContext
        const AudioContextClass = window.AudioContext || window.webkitAudioContext
        if (typeof AudioContextClass !== 'function') return null
        try {
          audioContext = new AudioContextClass({ latencyHint: 'interactive' })
        } catch {
          try {
            audioContext = new AudioContextClass()
          } catch {
            return null
          }
        }
        return audioContext
      }

      function loadBuffer(context) {
        if (bufferPromise === null) {
          bufferPromise = fetch(SOUND_ENDPOINT, { credentials: 'same-origin' })
            .then((response) => {
              if (!response.ok) throw new Error(`completion sound returned HTTP ${response.status}`)
              return response.arrayBuffer()
            })
            .then((bytes) => context.decodeAudioData(bytes))
            .catch((error) => {
              bufferPromise = null
              throw error
            })
        }
        return bufferPromise
      }

      // Browsers only allow an AudioContext to start after a user gesture. Run
      // this from capture-phase pointer and keyboard listeners so the first
      // click or key press in the page unlocks later automatic completion chimes.
      function unlock() {
        if (disposed) return
        const context = ensureContext()
        if (context === null) return
        try {
          if (context.state !== 'running') void context.resume().catch(() => {})
          void loadBuffer(context).catch(() => {})
        } catch {
          // Sound is optional; never let an audio failure affect the UI.
        }
      }

      async function play(force = false) {
        if (disposed) return false
        const context = ensureContext()
        if (context === null) return false
        try {
          if (context.state !== 'running') await context.resume()
          if (context.state !== 'running') return false
          const now = performance.now()
          if (!force && now - lastPlayedAt < 500) return false
          lastPlayedAt = now
          const buffer = await loadBuffer(context)
          if (disposed || context.state !== 'running') return false
          const source = context.createBufferSource()
          source.buffer = buffer
          const gain = context.createGain()
          gain.gain.value = 0.7
          source.connect(gain)
          gain.connect(context.destination)
          source.start()
          return true
        } catch {
          return false
        }
      }

      function installGestureUnlock() {
        const handler = () => unlock()
        window.addEventListener('pointerdown', handler, { capture: true, passive: true })
        window.addEventListener('keydown', handler, { capture: true, passive: true })
        return () => {
          window.removeEventListener('pointerdown', handler, true)
          window.removeEventListener('keydown', handler, true)
        }
      }

      function dispose() {
        disposed = true
        bufferPromise = null
        if (audioContext !== null) {
          void audioContext.close().catch(() => {})
          audioContext = null
        }
      }

      return { unlock, play, installGestureUnlock, dispose }
    }

    function RefreshIcon() {
      return h('svg', {
        className: 'dsh-api-balance-refresh-icon',
        viewBox: '0 0 24 24',
        width: 14,
        height: 14,
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.8,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': 'true',
      },
      h('path', { d: 'M20 12a8 8 0 0 1-8 8 9.7 9.7 0 0 1-6.7-2.7L3 15' }),
      h('path', { d: 'M3 20v-5h5' }),
      h('path', { d: 'M4 12a8 8 0 0 1 8-8 9.7 9.7 0 0 1 6.7 2.7L21 9' }),
      h('path', { d: 'M21 4v5h-5' }))
    }

    function ArrowIcon({ back = false } = {}) {
      return h('svg', {
        viewBox: '0 0 12 12',
        width: 10,
        height: 10,
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.3,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': 'true',
      },
      h('path', { d: back ? 'M9.5 6h-7M5.5 3l-3 3 3 3' : 'M2.5 6h7M6.5 3l3 3-3 3' }))
    }

    function createBalanceBar(ctx, soundSettings, completionSound) {
      return function BalanceBar(props) {
      const t = props.t
      const Portal = props.useDocumentPortal()
      const activePanelId = props.usePanelInfo((info) => info.activePanelId)
      const showingContext = activePanelId === CONTEXT_PANEL
      const sessionStatuses = props.useSessionStatus((statuses) => statuses)
      const subscribeSoundSettings = useCallback((listener) => soundSettings.subscribe(listener), [soundSettings])
      const readSoundSettings = useCallback(() => soundSettings.getSnapshot(), [soundSettings])
      const soundSettingSnapshot = useSyncExternalStore(subscribeSoundSettings, readSoundSettings, readSoundSettings)
      const soundEnabled = soundSettingSnapshot.status === 'ready' && soundSettingSnapshot.value?.completionSound === true
      const previousRunning = useRef(new Map())
      const [view, setView] = useState(null)
      const [transportFailed, setTransportFailed] = useState(false)
      const [localBusy, setLocalBusy] = useState(false)
      const [contextMissing, setContextMissing] = useState(false)
      const revisionRef = useRef(-1)
      const aliveRef = useRef(true)
      const manualRef = useRef(false)
      const missingDialogRef = useRef(null)
      const missingReturnFocusRef = useRef(null)

      const accept = useCallback((next) => {
        if (!next || typeof next.revision !== 'number') return
        if (next.revision < revisionRef.current) return
        setTransportFailed(false)
        if (next.revision === revisionRef.current) return
        revisionRef.current = next.revision
        setView(next)
      }, [])

      const toggleContext = useCallback(() => {
        try {
          ctx.layout.selectPanel(showingContext ? null : CONTEXT_PANEL)
          setContextMissing(false)
        } catch {
          setContextMissing(true)
        }
      }, [showingContext])

      const manualRefresh = useCallback(async () => {
        if (manualRef.current) return
        manualRef.current = true
        setLocalBusy(true)
        try {
          const next = await rpc({ op: 'refresh', force: true }, 25_000)
          if (aliveRef.current) accept(next)
        } catch {
          if (aliveRef.current) setTransportFailed(true)
        } finally {
          if (aliveRef.current) setLocalBusy(false)
          manualRef.current = false
        }
      }, [accept])

      useEffect(() => {
        aliveRef.current = true
        let cancelled = false

        const loadState = async () => {
          try {
            const next = await rpc({ op: 'state' }, 5_000)
            if (!cancelled) accept(next)
          } catch {
            if (!cancelled) setTransportFailed(true)
          }
        }

        const ensureFresh = async () => {
          try {
            const next = await rpc({ op: 'refresh', force: false }, 16_000)
            if (!cancelled) accept(next)
          } catch {
            if (!cancelled) setTransportFailed(true)
          }
        }

        void ensureFresh()
        const stateTimer = window.setInterval(() => {
          if (!document.hidden) void loadState()
        }, STATE_POLL_MS)
        const fallbackTimer = window.setInterval(() => {
          if (!document.hidden) void ensureFresh()
        }, FALLBACK_REFRESH_MS)
        const onVisibleOrFocus = () => {
          if (!document.hidden) {
            void ensureFresh()
            void loadState()
          }
        }
        document.addEventListener('visibilitychange', onVisibleOrFocus)
        window.addEventListener('focus', onVisibleOrFocus)

        return () => {
          cancelled = true
          aliveRef.current = false
          window.clearInterval(stateTimer)
          window.clearInterval(fallbackTimer)
          document.removeEventListener('visibilitychange', onVisibleOrFocus)
          window.removeEventListener('focus', onVisibleOrFocus)
        }
      }, [accept])

      useEffect(() => {
        const next = new Map()
        for (const [sessionId, status] of sessionStatuses) {
          if (typeof status?.running !== 'boolean') continue
          if (status.running) {
            next.set(sessionId, true)
            continue
          }
          next.set(sessionId, false)
          if (previousRunning.current.get(sessionId) === true && soundEnabled) {
            void completionSound.play()
          }
        }
        previousRunning.current = next
      }, [sessionStatuses, soundEnabled, completionSound])

      useEffect(() => {
        if (!contextMissing) return
        const dialog = missingDialogRef.current
        missingReturnFocusRef.current = document.activeElement
        const initial = dialog?.querySelector('[data-dsh-api-balance-autofocus]') ?? dialog
        if (initial && typeof initial.focus === 'function') initial.focus()
        const handleKeyDown = (event) => {
          if (event.key === 'Escape') {
            event.preventDefault()
            setContextMissing(false)
            return
          }
          if (event.key !== 'Tab' || !dialog) return
          const items = Array.from(dialog.querySelectorAll('a[href], button:not(:disabled), [tabindex="0"]'))
            .filter((item) => !item.closest('[inert], [hidden]'))
          const first = items[0] ?? dialog
          const last = items[items.length - 1] ?? dialog
          const active = document.activeElement
          if (event.shiftKey ? active === first || active === dialog : active === last) {
            event.preventDefault()
            ;(event.shiftKey ? last : first).focus()
          }
        }
        document.addEventListener('keydown', handleKeyDown)
        return () => {
          document.removeEventListener('keydown', handleKeyDown)
          const target = missingReturnFocusRef.current
          if (target instanceof HTMLElement && target.isConnected) target.focus()
        }
      }, [contextMissing])

      const busy = localBusy || view?.refreshing === true
      const summary = []

      if (view === null) {
        summary.push(h('span', {
          key: 'state',
          className: transportFailed ? 'dsh-api-balance-error' : 'dsh-api-balance-muted',
        }, transportFailed ? t('serviceUnavailable') : t('loading')))
      } else if (view.status === 'ready' || view.status === 'unavailable') {
        if (view.status === 'unavailable') {
          summary.push(h('span', { key: 'unavailable', className: 'dsh-api-balance-warn' }, t('apiUnavailable')))
          summary.push(h('span', { key: 'unavailable-sep', className: 'dsh-api-balance-sep', 'aria-hidden': 'true' }, '｜'))
        }
        const balances = Array.isArray(view.balances) ? view.balances : []
        balances.forEach((wallet, walletIndex) => {
          if (walletIndex > 0) {
            summary.push(h('span', {
              key: `currency-sep-${wallet.currency}`,
              className: 'dsh-api-balance-sep',
              'aria-hidden': 'true',
            }, '｜'))
          }
          const metrics = [
            ['total', t('total'), wallet.total],
            ['granted', t('granted'), wallet.granted],
            ['topped-up', t('toppedUp'), wallet.toppedUp],
          ]
          metrics.forEach(([id, label, value], metricIndex) => {
            if (metricIndex > 0) {
              summary.push(h('span', {
                key: `${wallet.currency}-${id}-sep`,
                className: 'dsh-api-balance-sep',
                'aria-hidden': 'true',
              }, '｜'))
            }
            summary.push(h('span', {
              key: `${wallet.currency}-${id}`,
              className: 'dsh-api-balance-metric',
            },
            h('span', { className: 'dsh-api-balance-muted' }, `${label} `),
            h('strong', { className: 'dsh-api-balance-amount' }, formatAmount(value, wallet.currency))))
          })
        })
      } else if (view.status === 'unconfigured') {
        summary.push(h('span', { key: 'state', className: 'dsh-api-balance-muted' }, t('unconfigured')))
      } else if (view.status === 'unsupported') {
        summary.push(h('span', { key: 'state', className: 'dsh-api-balance-muted' }, t('unsupported')))
      } else if (view.status === 'error') {
        const errorKey = ERROR_KEYS[view.errorCode] || 'errorGeneric'
        summary.push(h('span', { key: 'state', className: 'dsh-api-balance-error' }, t(errorKey)))
      } else {
        summary.push(h('span', { key: 'state', className: 'dsh-api-balance-muted' }, t('loading')))
      }

      let metaText = ''
      let metaWarning = false
      let metaTitle = ''
      if (busy) {
        metaText = t('refreshing')
      } else if (transportFailed && view !== null) {
        metaText = t('serviceUnavailable')
        metaWarning = true
      } else if (view?.stale === true) {
        metaText = t('stale')
        if (typeof view.fetchedAt === 'number') metaText += ` · ${formatClock(view.fetchedAt)}`
        metaWarning = true
      } else if (typeof view?.fetchedAt === 'number') {
        metaText = `${t('updated')} ${formatClock(view.fetchedAt)}`
      }
      if (metaText !== '') {
        const detailedTime = typeof view?.fetchedAt === 'number'
          ? `${t('updated')} ${new Date(view.fetchedAt).toLocaleString()}`
          : ''
        metaTitle = detailedTime === '' ? metaText : `${metaText} · ${detailedTime}`
      }

      const contextChildren = [
        h('span', { key: 'label', className: 'dsh-api-balance-label' }, t('label')),
        ...summary,
        h('span', { key: 'open', className: 'dsh-api-balance-open' },
          t(showingContext ? 'backToSession' : 'contextHint'),
          h(ArrowIcon, { back: showingContext })),
        metaText !== ''
          ? h('span', {
            key: 'meta',
            className: `dsh-api-balance-meta${metaWarning ? ' is-warning' : ''}`,
            title: metaTitle,
          }, metaText)
          : null,
      ]

      return h(React.Fragment, null,
        h('style', null, CSS),
        h('footer', {
          className: 'dsh-api-balance-root',
          'data-dsh-api-balance': '',
          'aria-busy': busy ? 'true' : undefined,
        },
        h('div', { className: 'dsh-api-balance-inner' },
          h('button', {
            type: 'button',
            className: `dsh-api-balance-context${showingContext ? ' is-back' : ''}`,
            title: t(showingContext ? 'backToSessionTitle' : 'openContext'),
            onClick: toggleContext,
          }, contextChildren),
          h('button', {
            type: 'button',
            className: `dsh-api-balance-refresh${busy ? ' is-busy' : ''}`,
            title: t('retry'),
            'aria-label': t('retry'),
            disabled: busy,
            onClick: manualRefresh,
          }, h(RefreshIcon))),
        contextMissing
          ? h(Portal, null,
            h('div', { className: 'dsh-api-balance-missing-root' },
              h('div', {
                className: 'dsh-api-balance-missing-mask',
                'aria-hidden': 'true',
                onClick: () => setContextMissing(false),
              }),
              h('div', {
                ref: missingDialogRef,
                className: 'dsh-api-balance-missing-dialog',
                role: 'dialog',
                'aria-modal': 'true',
                'aria-labelledby': 'dsh-api-balance-missing-title',
                'aria-describedby': 'dsh-api-balance-missing-description',
                tabIndex: -1,
              },
              h('h2', { id: 'dsh-api-balance-missing-title', className: 'dsh-api-balance-missing-title' }, t('contextMissingTitle')),
              h('p', { id: 'dsh-api-balance-missing-description', className: 'dsh-api-balance-missing-description' }, t('contextMissingDescription')),
              h('div', { className: 'dsh-api-balance-missing-address' },
                t('contextMissingAddress'),
                h('a', {
                  className: 'dsh-api-balance-missing-link',
                  href: DSH_CONTEXT_URL,
                  target: '_blank',
                  rel: 'noopener noreferrer',
                  'data-dsh-api-balance-autofocus': 'true',
                }, DSH_CONTEXT_URL)),
              h('p', { className: 'dsh-api-balance-missing-hint' }, t('contextMissingHint')),
              h('div', { className: 'dsh-api-balance-missing-actions' },
                h('button', {
                  type: 'button',
                  className: 'dsh-api-balance-missing-close',
                  onClick: () => setContextMissing(false),
                }, t('close'))))))
          : null)
      )
      }
    }

    function createCompletionSoundSetting(soundSettings, completionSound) {
      return function CompletionSoundSetting(props) {
        const t = props.t
        const subscribe = useCallback((listener) => soundSettings.subscribe(listener), [soundSettings])
        const read = useCallback(() => soundSettings.getSnapshot(), [soundSettings])
        const snapshot = useSyncExternalStore(subscribe, read, read)
        const [busy, setBusy] = useState(false)
        const [failed, setFailed] = useState(false)
        const ready = snapshot.status === 'ready'
        const enabled = ready && snapshot.value?.completionSound === true
        const disabled = busy || !ready || snapshot.writable !== true

        const change = useCallback((next) => {
          if (busy || !ready || snapshot.writable !== true) return
          setFailed(false)
          setBusy(true)
          completionSound.unlock()
          void soundSettings.set('completionSound', next).then((accepted) => {
            if (!accepted) {
              setFailed(true)
              return
            }
            if (next) void completionSound.play(true)
          }).catch(() => {
            setFailed(true)
          }).finally(() => {
            setBusy(false)
          })
        }, [busy, ready, snapshot.writable, soundSettings, completionSound])

        const warning = failed
          ? t('completionSoundSaveFailed')
          : snapshot.status === 'unavailable'
            ? t('completionSoundUnavailable')
            : ready && snapshot.writable !== true
              ? t('completionSoundReadOnly')
              : null

        return h('div', { className: 'dsh-api-balance-setting-row' },
          h('div', { className: 'dsh-api-balance-setting-copy' },
            h('div', { className: 'dsh-api-balance-setting-title' }, t('completionSoundTitle')),
            h('div', {
              id: 'dsh-api-balance-completion-sound-description',
              className: 'dsh-api-balance-setting-description',
            }, t('completionSoundDescription')),
            warning !== null
              ? h('div', { className: 'dsh-api-balance-setting-error', role: 'alert' }, warning)
              : null),
          h('button', {
            type: 'button',
            role: 'switch',
            'aria-checked': enabled,
            'aria-label': t('completionSoundTitle'),
            'aria-describedby': 'dsh-api-balance-completion-sound-description',
            className: 'dsh-api-balance-switch',
            disabled,
            onClick: () => change(!enabled),
          }, h('span', { className: 'dsh-api-balance-switch-thumb' })))
      }
    }

    return {
      inject: ['slots', 'layout', 'locale', 'configForms', 'uiSession', 'uiSession.sessionStatus'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register('apiBalanceBar', { zh, en }), 'api-balance-bar: locale')
        const completionSound = createCompletionSound()
        ctx.effect(() => {
          const removeGestureUnlock = completionSound.installGestureUnlock()
          return () => {
            removeGestureUnlock()
            completionSound.dispose()
          }
        }, 'api-balance-bar: completion sound')
        const soundSettings = ctx.configForms.get(SETTINGS_NAMESPACE)
        ctx.effect(() => ctx.slots.inject('shell.bottom', () => ctx.slots.register({
          name: 'shell.bottom',
          locale: 'apiBalanceBar',
        }, createBalanceBar(ctx, soundSettings, completionSound))), 'api-balance-bar: slot')
        ctx.effect(() => ctx.configForms.whileServed([SETTINGS_NAMESPACE], () => ctx.slots.inject(
          'settings.general.group.notifications.item',
          () => ctx.slots.register({
            name: 'settings.general.group.notifications.item',
            id: 'completion-sound',
            order: 10,
            locale: 'apiBalanceBar',
          }, createCompletionSoundSetting(soundSettings, completionSound)),
        )), 'api-balance-bar: completion sound setting')
      },
    }
  },
})
