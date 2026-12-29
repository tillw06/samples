import { bewerbungSchema } from "../shared/bewerbung-schema.js";
import { annehmen } from "./annehmen";
import { ART_LABEL } from "../shared/bewerbung-config.js";
import { driveDateiname } from "./drive";
import { bewerberMail, personalMail } from "./emails";
import { erstelleBewerbungsmappe, type Bewerbung } from "./pdf";
import { versenden } from "./versand";


export async function bewerbungSenden(b: Bewerbung, { eingang = new Date() } = {}) {
  const mappe = await erstelleBewerbungsmappe(b, { eingang });
  return versenden({
    mappe,
    anFirma: personalMail(b, mappe),
    anAbsender: bewerberMail(b, mappe),
    drivePfad: ["Bewerbungen", ART_LABEL[b.art]],
    driveName: driveDateiname(eingang, b.person.nachname, b.person.vorname, b.position),
  });
}

export default annehmen("bewerbung", bewerbungSchema, bewerbungSenden);
