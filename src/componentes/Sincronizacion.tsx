import type { EstadoNube, Nube } from '../nube/useNube'

const TEXTOS: Partial<Record<EstadoNube, string>> = {
  cargando: 'Conectando…',
  guardando: 'Guardando…',
  'al-dia': 'Todo guardado en la nube.',
  'sin-conexion': 'Sin conexión. Los cambios se guardan aquí y se subirán al recuperarla.',
  elegir: 'Elige arriba con qué datos te quedas.',
}

export function Sincronizacion({ nube }: { nube: Nube }) {
  if (nube.estado === 'no-disponible') return null

  return (
    <section>
      <h2>Sincronización</h2>
      {nube.correo === null ? (
        <>
          <p className="ayuda">Con tu cuenta de Google tendrás los mismos datos en todos tus equipos.</p>
          <div className="botones">
            <button type="button" className="principal" disabled={nube.estado === 'cargando'} onClick={nube.entrar}>
              Entrar con Google
            </button>
          </div>
        </>
      ) : (
        <>
          <p role="status">{TEXTOS[nube.estado]}</p>
          <p className="ayuda">Has entrado como {nube.correo}. Al salir, los datos se quedan también en este navegador.</p>
          <div className="botones">
            <button type="button" onClick={nube.salir}>
              Salir
            </button>
          </div>
        </>
      )}
      {nube.mensaje && <p role="alert">{nube.mensaje}</p>}
    </section>
  )
}
