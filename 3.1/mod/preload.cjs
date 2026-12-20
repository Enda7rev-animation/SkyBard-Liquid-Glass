// Surface only the two appearance operations via the host's contextBridge.
module.exports = function createAppearance(ipcRenderer) {
  return {
    setMaterial: kind => ipcRenderer.invoke('cloud:appearance',kind),
    onPower: callback => {
      const relay = (_event,battery) => callback(!!battery)
      ipcRenderer.on('cloud:power',relay)
      return () => ipcRenderer.removeListener('cloud:power',relay)
    }
  }
}
