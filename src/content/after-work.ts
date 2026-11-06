import type { Language } from '../lib/types'

// Keep fixed expressions together so taps explain their meaning in this sentence.
export type Gloss = readonly [text: string, meaning: string]
export type StoryLine = Record<Language, Gloss[]>

export const afterWork: StoryLine[] = [
  {
    sv: [['På fredag', 'el viernes'], ['får', 'recibe'], ['Lina', 'Lina'], ['ett', 'un'], ['meddelande', 'mensaje'], ['från', 'de'], ['Tomás.', 'Tomás']],
    es: [['El viernes', 'på fredag'], ['Lina', 'Lina'], ['recibe', 'får'], ['un', 'ett'], ['mensaje', 'meddelande'], ['de', 'från'], ['Tomás.', 'Tomás']],
  },
  {
    sv: [['”Ska vi ses', '¿nos juntamos?'], ['efter', 'después de'], ['jobbet?”', 'el trabajo']],
    es: [['“¿Nos juntamos', 'ska vi ses?'], ['después del', 'efter'], ['trabajo?”', 'jobbet']],
  },
  {
    sv: [['”Gärna!', '¡sí, con gusto!'], ['Vid sex', 'a las seis'], ['på', 'en'], ['torget?”', 'la plaza']],
    es: [['“¡Ya!', 'gärna / okej'], ['¿A las seis', 'vid sex'], ['en', 'på'], ['la', 'bestämd artikel'], ['plaza?”', 'torg']],
  },
  {
    sv: [['Lina', 'Lina'], ['köper', 'compra'], ['två', 'dos'], ['glassar', 'helados'], ['på vägen.', 'en el camino']],
    es: [['Lina', 'Lina'], ['compra', 'köper'], ['dos', 'två'], ['helados', 'glassar'], ['en el camino.', 'på vägen']],
  },
  {
    sv: [['När', 'cuando'], ['hon', 'ella'], ['kommer fram', 'llega'], ['börjar', 'empieza a'], ['det regna.', 'llover']],
    es: [['Cuando', 'när'], ['llega,', 'hon kommer fram'], ['empieza a', 'börjar'], ['llover.', 'regna']],
  },
  {
    sv: [['Bänken', 'la banca'], ['är', 'está'], ['blöt', 'mojada'], ['och', 'y'], ['torget', 'la plaza'], ['är', 'está'], ['tomt.', 'vacía']],
    es: [['La', 'bestämd artikel'], ['banca', 'bänk'], ['está', 'är'], ['mojada', 'blöt'], ['y', 'och'], ['la', 'bestämd artikel'], ['plaza', 'torg'], ['está', 'är'], ['vacía.', 'tom']],
  },
  {
    sv: [['”Var', 'dónde'], ['är', 'estás'], ['du?”', 'tú'], ['skriver', 'escribe'], ['hon.', 'ella']],
    es: [['“¿Dónde', 'var'], ['estás?”,', 'är du'], ['escribe', 'skriver'], ['ella.', 'hon']],
  },
  {
    sv: [['Någon', 'alguien'], ['vinkar', 'saluda con la mano'], ['från', 'desde'], ['kaféet', 'el café'], ['på hörnet.', 'de la esquina']],
    es: [['Alguien', 'någon'], ['la', 'henne'], ['saluda con la mano', 'vinkar till'], ['desde', 'från'], ['el café', 'kaféet'], ['de la esquina.', 'på hörnet']],
  },
  {
    sv: [['Tomás', 'Tomás'], ['har', 'tiene'], ['ett', 'un'], ['bord', 'mesa'], ['vid', 'junto a'], ['fönstret', 'la ventana'], ['och', 'y'], ['två', 'dos'], ['koppar', 'tazas'], ['kaffe.', 'de café']],
    es: [['Tomás', 'Tomás'], ['tiene', 'har'], ['una', 'en'], ['mesa', 'bord'], ['junto a', 'vid'], ['la ventana', 'fönstret'], ['y', 'och'], ['dos', 'två'], ['tazas', 'koppar'], ['de café.', 'kaffe']],
  },
  {
    sv: [['Lina', 'Lina'], ['håller upp', 'levanta'], ['glassarna.', 'los helados']],
    es: [['Lina', 'Lina'], ['levanta', 'håller upp'], ['los helados.', 'glassarna']],
  },
  {
    sv: [['”Perfekt”,', 'perfecto'], ['säger', 'dice'], ['Tomás.', 'Tomás']],
    es: [['“Perfecto”,', 'perfekt'], ['dice', 'säger'], ['Tomás.', 'Tomás']],
  },
  {
    sv: [['”En', 'uno'], ['till', 'para'], ['varje', 'cada'], ['kopp!”', 'taza']],
    es: [['“¡Uno', 'en'], ['para', 'till'], ['cada', 'varje'], ['taza!”', 'kopp']],
  },
]
