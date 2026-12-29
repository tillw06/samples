/* Dateien für den Versand vorbereiten: Fotos verkleinern, alles als Base64 */
const base64 = (blob) => new Promise((gut, schlecht) => {
  const leser = new FileReader()
  leser.onload = () => gut(String(leser.result).split(',')[1] || '')
  leser.onerror = () => schlecht(new Error('Datei konnte nicht gelesen werden.'))
  leser.readAsDataURL(blob)
})

export async function verarbeiteDatei(datei) {
  if (datei.type === 'application/pdf') return { name: datei.name, type: datei.type, size: datei.size, data: await base64(datei) }
  if (!datei.type.startsWith('image/')) throw new Error(`„${datei.name}“: Bitte nur PDF, JPG oder PNG auswählen.`)
  const bild = await createImageBitmap(datei).catch(() => { throw new Error(`„${datei.name}“ ließ sich nicht lesen. Bitte als JPG, PNG oder PDF auswählen.`) })
  const mass = Math.min(1, 2000 / Math.max(bild.width, bild.height))
  // JPG immer neu zeichnen: Die Drehung vom Handy steht nur in den EXIF-Daten, und die beachtet das PDF nicht
  if (mass === 1 && datei.size <= 400 * 1024 && datei.type === 'image/png') return { name: datei.name, type: datei.type, size: datei.size, data: await base64(datei) }
  const flaeche = document.createElement('canvas')
  flaeche.width = Math.round(bild.width * mass)
  flaeche.height = Math.round(bild.height * mass)
  const stift = flaeche.getContext('2d')
  stift.fillStyle = '#ffffff'
  stift.fillRect(0, 0, flaeche.width, flaeche.height)
  stift.drawImage(bild, 0, 0, flaeche.width, flaeche.height)
  bild.close?.()
  const blob = await new Promise((r) => flaeche.toBlob(r, 'image/jpeg', 0.82))
  if (!blob) throw new Error(`„${datei.name}“ konnte nicht verarbeitet werden.`)
  return { name: `${datei.name.replace(/\.[^.]+$/, '') || 'bild'}.jpg`, type: 'image/jpeg', size: blob.size, data: await base64(blob) }
}
