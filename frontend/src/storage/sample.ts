import {FORMAT_VERSION, ProjectData} from "./projectSchema";
import {Member} from "../domain/member";
import {Ownership} from "../domain/ownership";
import {Category, TreeNode} from "../domain/tree";
import {Area} from "../domain/area";

export function createSampleProject(): ProjectData {
  const mia: Member = { id: crypto.randomUUID(), name: "Mia" };
  const jonas: Member = { id: crypto.randomUUID(), name: "Jonas" };
  const ownedBy = (...members: Member[]): Ownership => ({ memberIds: members.map(m => m.id) });

  return {
    version: FORMAT_VERSION,
    members: [mia, jonas],
    children: [
      category("Essen",
        area("Vorräte", 3, "Im Haus ist immer genug von dem da, was wir regelmäßig brauchen, und nichts verdirbt ungenutzt.",
          ownedBy(mia), "Vorratsschrank, Gefrierschrank, Basics wie Mehl, Reis, Öl.\nEinkaufsliste hängt an der Kühlschranktür."),
        area("Wochenplanung", 2, "Für jeden Tag der Woche ist klar, was gekocht wird, und alles dafür ist im Haus.", ownedBy(mia)),
        area("Kochen", 4, "Jeden Tag gibt es eine warme, abwechslungsreiche Mahlzeit, und die Küche ist danach aufgeräumt.", ownedBy(jonas)),
      ),
      category("Gesundheit",
        area("Vorsorge und Arzttermine", 3, "Alle Vorsorgetermine und Impfungen sind aktuell, für die ganze Familie.", ownedBy(mia)),
        area("Hausapotheke", 1, "Die Hausapotheke ist gefüllt, und nichts darin ist abgelaufen.", ownedBy(mia)),
      ),
      category("Kinder und Lernen",
        category("Lernen",
          area("Lernmaterial", 2, "Jedes Kind hat das Material, das es für sein aktuelles Lernen braucht.", ownedBy(mia)),
          area("Lernbegleitung", 3, "Die Kinder haben Zugang zu Menschen, Orten und Angeboten, die zu ihren aktuellen Interessen passen.", ownedBy(mia)),
        ),
        area("Kleidung der Kinder", 2,
          "Die Kinder haben immer ausreichend Kleidung, winters wie sommers. Was in der jeweiligen Saison nicht gebraucht wird, ist im Lager; was zu klein ist, ist weggegeben.",
          ownedBy(mia), "Lager: Keller, Kisten nach Größe beschriftet.\nZu klein gewordenes geht an die Nachbarn oder auf den Flohmarkt."),
        area("Freundschaften und Einladungen", 2, "Die Kinder sehen regelmäßig ihre Freundinnen und Freunde, Einladungen und Geschenke sind erledigt.", ownedBy(mia)),
      ),
      category("Haushalt",
        area("Wäsche", 2, "Alle haben saubere Kleidung im Schrank, und die Wäsche liegt nie länger als zwei Tage.",
          { memberIds: [mia.id], handoverTo: [jonas.id] }),
        area("Sauberkeit und Ordnung", 3, "Das Haus ist so sauber und aufgeräumt, dass sich alle darin wohlfühlen.", ownedBy(mia)),
        area("Müll und Recycling", 1, "Der Müll ist getrennt und rechtzeitig draußen."),
        area("Reparaturen", 1, "Was kaputt ist, wird zeitnah angestoßen und repariert."),
      ),
      category("Garten",
        area("Gemüsegarten", 2, "Der Garten ist bepflanzt, bewässert, und die Ernte wird verarbeitet.", ownedBy(mia)),
      ),
      category("Finanzen und Verwaltung",
        area("Rechnungen und Fristen", 2, "Alle Rechnungen sind bezahlt, und keine Frist läuft unbemerkt ab."),
        area("Verträge und Versicherungen", 1, "Verträge und Versicherungen sind geprüft und passen zu unserer Situation."),
      ),
      category("Soziales",
        area("Geschenke und Besuche", 2, "Für die Menschen, die uns wichtig sind, gibt es Geschenke und Besuche zur richtigen Zeit.", ownedBy(mia)),
      ),
    ],
  };
}

function category(name: string, ...children: TreeNode[]): Category {
  return { id: crypto.randomUUID(), name, children };
}

function area(name: string, weight: number, outcome: string, ownership?: Ownership, notes = ""): Area {
  return { id: crypto.randomUUID(), name, weight, outcome, notes, ...(ownership && { ownership }) };
}
