import { afterWork } from './after-work'
import type { StoryLine } from './after-work'
import type { Language } from '../lib/types'

export interface Story {
  id: string
  title: Record<Language, string>
  level: 'Easy' | 'A little harder'
  illustrations: { afterSentence: number; alt: string }[]
  lines: StoryLine[]
}

export const stories: Story[] = [
  {
    id: 'the-bag', title: { sv: 'Väskan', es: 'El bolso' }, level: 'Easy',
    illustrations: [
      { afterSentence: 4, alt: 'Red shoes sit under the kitchen chair in a patch of sunlight.' },
      { afterSentence: 7, alt: 'The ginger cat is curled inside a yellow bag under the table, its striped tail hanging out.' },
    ],
    lines: [
      {
        sv: [['Min', 'mi'], ['katt', 'gata'], ['sover.', 'duerme']],
        es: [['Mi', 'min'], ['gata', 'honkatt'], ['duerme.', 'sover']],
      },
      {
        sv: [['Jag', 'yo'], ['letar efter', 'busco'], ['min', 'mi'], ['väska.', 'bolso']],
        es: [['Busco', 'jag letar efter'], ['mi', 'min'], ['bolso.', 'väska']],
      },
      {
        sv: [['Är', 'está'], ['den', 'el bolso'], ['under', 'debajo de'], ['stolen?', 'la silla']],
        es: [['¿Está', 'är den'], ['debajo de', 'under'], ['la silla?', 'stolen']],
      },
      {
        sv: [['Nej,', 'no'], ['där', 'ahí'], ['ligger', 'están'], ['mina', 'mis'], ['skor.', 'zapatos']],
        es: [['No,', 'nej'], ['ahí', 'där'], ['están', 'ligger'], ['mis', 'mina'], ['zapatos.', 'skor']],
      },
      {
        sv: [['Jag', 'yo'], ['ser', 'veo'], ['en', 'una'], ['svans', 'cola'], ['under', 'debajo de'], ['bordet.', 'la mesa']],
        es: [['Veo', 'jag ser'], ['una', 'en'], ['cola', 'svans'], ['debajo de', 'under'], ['la mesa.', 'bordet']],
      },
      {
        sv: [['Där', 'ahí'], ['är', 'está'], ['väskan!', 'el bolso']],
        es: [['¡Ahí', 'där'], ['está', 'är'], ['el bolso!', 'väskan']],
      },
      {
        sv: [['Och', 'y'], ['katten', 'la gata'], ['sover', 'duerme'], ['i', 'en'], ['den.', 'él (el bolso)']],
        es: [['Y', 'och'], ['la gata', 'katten'], ['duerme', 'sover'], ['adentro.', 'där inne']],
      },
    ],
  },
  {
    id: 'last-roll', title: { sv: 'Sista brödet', es: 'La última marraqueta' }, level: 'Easy',
    illustrations: [
      { afterSentence: 3, alt: 'One marraqueta sits between two plates beside avocado and butter.' },
      { afterSentence: 6, alt: 'Father and daughter smile across the breakfast table, each holding a piece of bread.' },
    ],
    lines: [
      {
        sv: [['Pappa', 'papá'], ['dukar', 'pone la mesa'], ['för', 'para'], ['två.', 'dos']],
        es: [['Papá', 'pappa'], ['pone la mesa', 'dukar'], ['para', 'för'], ['dos.', 'två']],
      },
      {
        sv: [['Det finns', 'hay'], ['smör', 'mantequilla'], ['och', 'y'], ['en', 'una'], ['avokado.', 'palta']],
        es: [['Hay', 'det finns'], ['mantequilla', 'smör'], ['y', 'och'], ['una', 'en'], ['palta.', 'avokado']],
      },
      {
        sv: [['Men', 'pero'], ['i', 'en'], ['korgen', 'la canasta'], ['finns', 'hay'], ['bara', 'solo'], ['ett', 'un'], ['bröd.', 'pan']],
        es: [['Pero', 'men'], ['en', 'i'], ['la canasta', 'korgen'], ['solo', 'bara'], ['queda', 'finns kvar'], ['una marraqueta.', 'ett chilenskt frukostbröd']],
      },
      {
        sv: [['”Ta', 'toma'], ['det', 'el pan'], ['du”,', 'tú'], ['säger', 'dice'], ['pappa.', 'papá']],
        es: [['“Tómalo', 'ta det'], ['tú”,', 'du'], ['dice', 'säger'], ['papá.', 'pappa']],
      },
      {
        sv: [['Jag', 'yo'], ['delar', 'parto'], ['brödet', 'el pan'], ['på mitten.', 'por la mitad']],
        es: [['Parto', 'jag delar'], ['el pan', 'brödet'], ['por la mitad.', 'på mitten']],
      },
      {
        sv: [['”Nu', 'ahora'], ['finns det', 'hay'], ['frukost', 'desayuno'], ['åt', 'para'], ['oss båda.”', 'los dos']],
        es: [['“Ahora', 'nu'], ['hay', 'finns det'], ['desayuno', 'frukost'], ['para', 'åt'], ['los dos.”', 'oss båda']],
      },
    ],
  },
  {
    id: 'after-work', title: { sv: 'Efter jobbet', es: 'Después del trabajo' }, level: 'Easy', lines: afterWork,
    illustrations: [
      { afterSentence: 6, alt: 'Lina sits on a bench in her yellow coat holding two ice cream cones as rain falls on the square.' },
      { afterSentence: 10, alt: 'Tomás waves from a table with two coffees as Lina arrives with the ice creams.' },
    ],
  },
  {
    id: 'umbrella', title: { sv: 'Fel paraply', es: 'El paraguas equivocado' }, level: 'A little harder',
    illustrations: [
      { afterSentence: 3, alt: 'The woman in the teal coat stops in the rain to examine the wooden umbrella handle.' },
      { afterSentence: 7, alt: 'She walks with her silver-haired neighbor in the sunshine, their black umbrellas folded.' },
    ],
    lines: [
      {
        sv: [['När', 'cuando'], ['jag gick ut', 'salí'], ['från', 'de'], ['kaféet', 'el café'], ['tog jag', 'tomé'], ['ett', 'un'], ['svart', 'negro'], ['paraply.', 'paraguas']],
        es: [['Cuando', 'när'], ['salí', 'jag gick ut'], ['del café,', 'från kaféet'], ['tomé', 'tog jag'], ['un', 'ett'], ['paraguas', 'paraply'], ['negro.', 'svart']],
      },
      {
        sv: [['Först', 'solo entonces'], ['vid', 'en'], ['hörnet', 'la esquina'], ['såg jag', 'vi'], ['ett namn', 'un nombre'], ['på', 'en'], ['handtaget.', 'el mango']],
        es: [['Recién', 'först'], ['en', 'vid'], ['la esquina', 'hörnet'], ['vi', 'såg jag'], ['un nombre', 'ett namn'], ['en', 'på'], ['el mango.', 'handtaget']],
      },
      {
        sv: [['Det var', 'era'], ['min grannes', 'de mi vecina'], ['namn!', 'nombre']],
        es: [['¡Era', 'det var'], ['el nombre', 'namnet'], ['de mi vecina!', 'på min granne']],
      },
      {
        sv: [['Jag vände om', 'volví'], ['trots att', 'aunque'], ['jag redan var', 'ya estaba'], ['sen.', 'atrasada']],
        es: [['Volví', 'jag vände om'], ['aunque', 'trots att'], ['ya', 'redan'], ['estaba', 'jag var'], ['atrasada.', 'sen']],
      },
      {
        sv: [['Hon väntade', 'ella esperaba'], ['vid', 'junto a'], ['dörren', 'la puerta'], ['med', 'con'], ['mitt', 'mi'], ['paraply.', 'paraguas']],
        es: [['Ella', 'hon'], ['esperaba', 'väntade'], ['junto a', 'vid'], ['la puerta', 'dörren'], ['con', 'med'], ['mi', 'mitt'], ['paraguas.', 'paraply']],
      },
      {
        sv: [['När', 'cuando'], ['vi bytte', 'intercambiamos'], ['paraplyer', 'los paraguas'], ['hade det redan slutat', 'ya había dejado de'], ['regna.', 'llover']],
        es: [['Cuando', 'när'], ['intercambiamos', 'vi bytte'], ['los paraguas,', 'paraplyerna'], ['ya', 'redan'], ['había dejado de', 'hade det slutat'], ['llover.', 'regna']],
      },
      {
        sv: [['Vi gick', 'nos fuimos'], ['hem', 'a casa'], ['tillsammans', 'juntas'], ['i solen.', 'bajo el sol']],
        es: [['Nos fuimos', 'vi gick'], ['juntas', 'tillsammans'], ['a casa', 'hem'], ['bajo el sol.', 'i solen']],
      },
    ],
  },
  {
    id: 'last-bus', title: { sv: 'Sista bussen', es: 'La última micro' }, level: 'A little harder',
    illustrations: [
      { afterSentence: 3, alt: 'Mateo looks up from his phone at the bus stop.' },
      { afterSentence: 7, alt: 'Mateo and his sister walk together under the streetlights with her bicycle.' },
    ],
    lines: [
      {
        sv: [['När', 'cuando'], ['Mateo', 'Mateo'], ['kom fram', 'llegó'], ['till hållplatsen', 'al paradero'], ['hade', 'había'], ['sista bussen', 'la última micro'], ['redan gått.', 'salido ya']],
        es: [['Cuando', 'när'], ['Mateo', 'Mateo'], ['llegó', 'kom fram'], ['al paradero,', 'till hållplatsen'], ['la última', 'den sista'], ['micro', 'bussen'], ['ya', 'redan'], ['había salido.', 'hade gått']],
      },
      {
        sv: [['Han satte sig', 'se sentó'], ['på bänken', 'en la banca'], ['och', 'y'], ['tog fram', 'sacó'], ['mobilen.', 'el celular']],
        es: [['Se sentó', 'han satte sig'], ['en', 'på'], ['la banca', 'bänken'], ['y', 'och'], ['sacó', 'tog fram'], ['el celular.', 'mobilen']],
      },
      {
        sv: [['Precis när', 'justo cuando'], ['han skulle ringa', 'iba a llamar a'], ['sin syster', 'su hermana'], ['hörde han', 'escuchó'], ['sitt namn.', 'su nombre']],
        es: [['Justo cuando', 'precis när'], ['iba a llamar', 'han skulle ringa'], ['a su hermana,', 'sin syster'], ['escuchó', 'hörde han'], ['su nombre.', 'sitt namn']],
      },
      {
        sv: [['En kvinna', 'una mujer'], ['på cykel', 'en bicicleta'], ['stannade', 'se detuvo'], ['framför', 'frente a'], ['honom.', 'él']],
        es: [['Una', 'en'], ['mujer', 'kvinna'], ['en bicicleta', 'på cykel'], ['se detuvo', 'stannade'], ['frente a', 'framför'], ['él.', 'honom']],
      },
      {
        sv: [['Det var', 'era'], ['hans syster,', 'su hermana'], ['som också', 'que también'], ['var på väg', 'iba camino'], ['hem.', 'a casa']],
        es: [['Era', 'det var'], ['su hermana,', 'hans syster'], ['que', 'som'], ['también', 'också'], ['iba', 'var på väg'], ['camino a casa.', 'hemåt']],
      },
      {
        sv: [['Hon klev av', 'se bajó de'], ['cykeln', 'la bicicleta'], ['för att', 'para'], ['gå', 'caminar'], ['med', 'con'], ['honom.', 'él']],
        es: [['Se bajó', 'hon klev av'], ['de la bicicleta', 'cykeln'], ['para', 'för att'], ['caminar', 'gå'], ['con él.', 'med honom']],
      },
      {
        sv: [['För första gången', 'por primera vez'], ['på länge', 'en mucho tiempo'], ['hann de', 'tuvieron tiempo de'], ['prata', 'conversar'], ['i lugn och ro.', 'con calma']],
        es: [['Por primera vez', 'för första gången'], ['en mucho tiempo,', 'på länge'], ['tuvieron tiempo de', 'hann de'], ['conversar', 'prata'], ['con calma.', 'i lugn och ro']],
      },
    ],
  },
]
