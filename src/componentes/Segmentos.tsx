import { useId } from 'react'

interface Props<T extends string> {
  titulo: string
  opciones: Record<T, string>
  valor: T
  alCambiar: (valor: T) => void
}

/** Elección entre pocas opciones, todas a la vista. */
export function Segmentos<T extends string>({ titulo, opciones, valor, alCambiar }: Props<T>) {
  const grupo = useId()
  return (
    <fieldset className="segmentos">
      <legend>{titulo}</legend>
      <div>
        {(Object.entries(opciones) as [T, string][]).map(([clave, nombre]) => (
          <label key={clave}>
            <input type="radio" name={grupo} checked={clave === valor} onChange={() => alCambiar(clave)} />
            <span>{nombre}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
