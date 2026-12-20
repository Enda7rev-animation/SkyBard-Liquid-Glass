// Installed inside the existing trusted IPC boundary, after app.whenReady.
module.exports = function installGlass(electron, handleTrusted, platform = process.platform, release = require('node:os').release()) {
  const { BrowserWindow, powerMonitor, nativeTheme } = electron
  const modern = platform === 'win32' && Number(release.split('.')[2]) >= 22621
  const clients = new Set()
  function power() {
    try { return !!powerMonitor.isOnBatteryPower() } catch { return false }
  }
  function notify(battery) {
    for(const client of clients) {
      if (!client.isDestroyed()) client.send('cloud:power', battery)
    }
  }
  powerMonitor.on('on-battery', () => notify(true))
  powerMonitor.on('on-ac', () => notify(false))
  handleTrusted('cloud:appearance', (event, kind) => {
    if(!['cloud','mica','acrylic'].includes(kind)) throw new TypeError('Unknown finish')
    const client=event.sender, win=BrowserWindow.fromWebContents(client)
    if (!win || win.isDestroyed()) return {native:false,applied:'cloud',battery:power()}
    if(!clients.has(client)){
      clients.add(client)
      client.once('destroyed',()=>clients.delete(client))
    }
    let native = modern && typeof win.setBackgroundMaterial === 'function'
    let applied = 'cloud'
    if(native) {
      try {
        if(kind==='cloud' || nativeTheme.shouldUseHighContrastColors) {
          win.setBackgroundMaterial('none')
          win.setBackgroundColor('#0c214b')
          native = !nativeTheme.shouldUseHighContrastColors
        } else {
          win.setBackgroundMaterial(kind)
          win.setBackgroundColor('#00000000')
          applied = kind
        }
      } catch {
        native=false
        try { win.setBackgroundMaterial('none');win.setBackgroundColor('#0c214b') } catch {}
      }
    }
    return {native,applied,battery:power()}
  })
}
