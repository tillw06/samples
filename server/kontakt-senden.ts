import { kontaktSchema } from "../shared/kontakt-schema.js";
import { annehmen } from "./annehmen";
import { driveDateiname } from "./drive";
import { anfrageMail, interessentMail } from "./emails";
import { erstelleAnfrage, type Kontakt } from "./pdf";
import { versenden } from "./versand";


export async function kontaktSenden(k: Kontakt, { eingang = new Date() } = {}) {
  const mappe = await erstelleAnfrage(k, { eingang });
  return versenden({
    mappe,
    anFirma: anfrageMail(k, mappe),
    anAbsender: interessentMail(k, mappe),
    drivePfad: ["Anfragen"],
    driveName: driveDateiname(eingang, "Anfrage", k.name),
  });
}

export default annehmen("kontakt", kontaktSchema, kontaktSenden);
