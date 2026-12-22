// Los temporizadores de un worker siguen puntuales con la pestaña en segundo plano;
// los de la página pueden quedarse en uno por minuto, y los avisos llegarían tarde.
function avisar() {
  self.postMessage(null)
  self.setTimeout(avisar, 1000 - (Date.now() % 1000))
}

avisar()

export {}
