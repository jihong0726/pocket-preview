// Private preview. The invitation fragment is processed only in this browser.
;(() => {
  const setMessage = (title, hint, retry = false) => {
    document.getElementById('status').textContent = title
    document.getElementById('hint').textContent = hint
    document.getElementById('again').hidden = !retry
  }
  document.getElementById('again').onclick = () => location.reload()
  const incomplete = () =>
    setMessage('请使用完整的测试链接', '请从邀请消息重新打开，或用 iPhone 相机扫描原始二维码。')
  async function start() {
    const invitation = location.hash.slice(1)
    if (!/^[a-zA-Z0-9_-]{43}$/.test(invitation)) return incomplete()
    if (!window.crypto?.subtle || !window.structuredClone || !window.HTMLDialogElement) {
      return setMessage(
        '请用新版 Safari 打开',
        '需要支持安全预览的浏览器，请将 iPhone 更新至 iOS 16.4 或以上。',
      )
    }
    let payload
    try {
      const file = await fetch('./preview.bin', {
        cache: 'no-store',
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
      })
      if (!file.ok) throw Error()
      payload = new Uint8Array(await file.arrayBuffer())
    } catch {
      return setMessage('暂时无法加载', '请检查网络连接后再试。', true)
    }
    let content
    try {
      const raw = Uint8Array.from(atob(invitation.replace(/-/g, '+').replace(/_/g, '/') + '='), (c) =>
        c.charCodeAt(0),
      )
      const key = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt'])
      content = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: payload.slice(0, 12) },
        key,
        payload.slice(12),
      )
    } catch {
      return incomplete()
    }
    const url = URL.createObjectURL(new Blob([content], { type: 'text/javascript' }))
    const app = document.createElement('script')
    app.src = url
    app.onload = () => URL.revokeObjectURL(url)
    app.onerror = () => {
      URL.revokeObjectURL(url)
      setMessage('打开失败', '请在 Safari 中重新打开完整链接。', true)
    }
    document.head.appendChild(app)
  }
  void start()
})()
