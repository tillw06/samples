import bilder from '../bilder.json'

/* Bild aus public/img in passender Größe. Angelegt werden die Dateien mit scripts/bilder.mjs.
   sizes sagt dem Browser, wie breit das Bild angezeigt wird, z. B. "(min-width: 1024px) 50vw, 100vw". */
export default function Bild({ name, alt, sizes = '100vw', prio = false, ...rest }) {
  const b = bilder[name]
  if (!b) throw new Error(`Bild „${name}“ steht nicht in src/bilder.json. Mit scripts/bilder.mjs anlegen.`)
  return (
    <img
      src={`/img/${name}-${b.breiten[Math.min(1, b.breiten.length - 1)]}.webp`}
      srcSet={b.breiten.map((w) => `/img/${name}-${w}.webp ${w}w`).join(', ')}
      sizes={sizes} width={b.w} height={b.h} alt={alt} decoding="async"
      loading={prio ? 'eager' : 'lazy'} fetchPriority={prio ? 'high' : undefined} {...rest}
    />
  )
}
