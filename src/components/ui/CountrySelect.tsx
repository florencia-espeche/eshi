import { countryOptions, normalizeCountry, countryName } from '@/lib/countries'
import { pick4 } from '@/i18n/pick'

// Selector de país con todos los países, en el idioma de la página y en orden alfabético.
// El valor que guarda es el código ISO ("AR", "GB"), igual que antes. Si la dirección tiene un país escrito a mano
// ("Argentina", "usa"), se reconoce y se muestra elegido; si no se reconoce, se conserva como una opción más
// para no perder lo que había guardado.
export function CountrySelect({ value, onChange, lang, className, id, name, required }: {
  value: string
  onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void
  lang: string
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
      {!current && <option value="" disabled>{pick4(lang, 'Seleccioná un país', 'Select a country', 'Sélectionnez un pays', 'Seleziona un paese')}</option>}
      {unknown && <option value={unknown}>{unknown}</option>}
      {countryOptions(lang).map(c => (
        <option key={c.code} value={c.code}>{countryName(c.code, lang)}</option>
      ))}
    </select>
  )
}
