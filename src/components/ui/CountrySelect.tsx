import { countryOptions, normalizeCountry } from '@/lib/countries'

// Selector de país con todos los países, en el idioma de la página y en orden alfabético.
// El valor que guarda es el código ISO ("AR", "GB"), igual que antes. Si la dirección tiene un país escrito a mano
// ("Argentina", "usa"), se reconoce y se muestra elegido; si no se reconoce, se conserva como una opción más
// para no perder lo que había guardado.
export function CountrySelect({ value, onChange, lang, className, id, name, required }: {
  value: string
  onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void
  lang: 'es' | 'en'
  className?: string
  id?: string
  name?: string
  required?: boolean
}) {
  const code = normalizeCountry(value)
  const current = code || value || ''
  const unknown = value && !code ? value : null
  return (
    <select id={id} name={name} required={required} value={current} onChange={onChange} className={className}>
      {!current && <option value="" disabled>{lang === 'es' ? 'Seleccioná un país' : 'Select a country'}</option>}
      {unknown && <option value={unknown}>{unknown}</option>}
      {countryOptions(lang).map(c => (
        <option key={c.code} value={c.code}>{lang === 'es' ? c.es : c.en}</option>
      ))}
    </select>
  )
}
