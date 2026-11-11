import { afterWork } from './after-work.ts'
import { moreStories } from './more-stories.ts'
import { everydayStories } from './everyday-stories.ts'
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
  ...everydayStories,
  ...moreStories,
  {
    id: 'one-more-lemon', title: { sv: 'En citron till', es: 'Un limón más' }, level: 'Easy',
    illustrations: [
      { afterSentence: 5, alt: 'Inés crouches beside a torn paper bag to pick up the lemons rolling across the market pavement.' },
      { afterSentence: 8, alt: 'The vendor slips one last lemon into the red cloth bag that Inés holds open.' },
    ],
    lines: [
      {
        sv: [['Inés', 'Inés'], ['köper', 'compra'], ['citroner', 'limones'], ['på marknaden.', 'en la feria']],
        es: [['Inés', 'Inés'], ['compra', 'köper'], ['limones', 'citroner'], ['en la feria.', 'på marknaden']],
      },
      {
        sv: [['”Är', 'están'], ['de', 'los limones'], ['mogna?”', 'maduros'], ['frågar', 'pregunta'], ['hon.', 'ella']],
        es: [['“¿Están', 'är de'], ['maduros?”,', 'mogna'], ['pregunta', 'frågar'], ['ella.', 'hon']],
      },
      {
        sv: [['Säljaren', 'el vendedor'], ['nickar', 'asiente'], ['och', 'y'], ['fyller', 'llena'], ['en papperspåse.', 'una bolsa de papel']],
        es: [['El vendedor', 'säljaren'], ['asiente', 'nickar'], ['y', 'och'], ['llena', 'fyller'], ['una bolsa', 'en påse'], ['de papel.', 'av papper']],
      },
      {
        sv: [['Påsen', 'la bolsa'], ['går sönder.', 'se rompe']],
        es: [['La bolsa', 'påsen'], ['se rompe.', 'går sönder']],
      },
      {
        sv: [['Inés', 'Inés'], ['försöker', 'trata de'], ['fånga', 'atrapar'], ['citronerna', 'los limones'], ['som', 'que'], ['rullar', 'ruedan'], ['iväg.', 'lejos']],
        es: [['Inés', 'Inés'], ['trata de', 'försöker'], ['atrapar', 'fånga'], ['los limones', 'citronerna'], ['que', 'som'], ['se van rodando.', 'rullar iväg']],
      },
      {
        sv: [['Sedan', 'después'], ['öppnar', 'abre'], ['hon', 'ella'], ['sin röda tygväska.', 'su bolso rojo de tela']],
        es: [['Después', 'sedan'], ['abre', 'öppnar hon'], ['su bolso', 'sin väska'], ['rojo', 'röda'], ['de tela.', 'av tyg']],
      },
      {
        sv: [['”Här', 'aquí'], ['ryms', 'caben'], ['alla.”', 'todos']],
        es: [['“Aquí', 'här'], ['caben', 'får plats'], ['todos.”', 'alla']],
      },
      {
        sv: [['Säljaren', 'el vendedor'], ['ler', 'sonríe'], ['och', 'y'], ['lägger i', 'mete'], ['en citron till.', 'un limón más']],
        es: [['El vendedor', 'säljaren'], ['sonríe', 'ler'], ['y', 'och'], ['mete', 'lägger i'], ['un limón', 'en citron'], ['más.', 'till']],
      },
    ],
  },
  {
    id: 'lights-out', title: { sv: 'När strömmen gick', es: 'Cuando se cortó la luz' }, level: 'A little harder',
    illustrations: [
      { afterSentence: 3, alt: 'Dani watches his grandmother holding a candle beside an open kitchen drawer.' },
      { afterSentence: 8, alt: 'The kitchen lamp is glowing again as Dani plays guitar and his grandmother sings.' },
    ],
    lines: [
      {
        sv: [['Dani', 'Dani'], ['och', 'y'], ['hans mormor', 'su abuela materna'], ['satt och fikade', 'estaban tomando once'], ['i köket.', 'en la cocina']],
        es: [['Dani', 'Dani'], ['y', 'och'], ['su abuela', 'hans mormor'], ['estaban tomando once', 'satt och kvällsfikade'], ['en la cocina.', 'i köket']],
      },
      {
        sv: [['Precis när', 'justo cuando'], ['han skulle', 'iba a'], ['sätta på', 'prender'], ['radion', 'la radio'], ['gick strömmen.', 'se cortó la luz']],
        es: [['Justo cuando', 'precis när'], ['iba a', 'han skulle'], ['prender', 'sätta på'], ['la radio,', 'radion'], ['se cortó la luz.', 'gick strömmen']],
      },
      {
        sv: [['Mormor', 'la abuela'], ['tog fram', 'sacó'], ['ett stearinljus', 'una vela'], ['ur', 'de'], ['lådan.', 'el cajón']],
        es: [['La abuela', 'mormor'], ['sacó', 'tog fram'], ['una vela', 'ett stearinljus'], ['del cajón.', 'ur lådan']],
      },
      {
        sv: [['”Kommer du ihåg', 'te acuerdas de'], ['sången', 'la canción'], ['som jag sjöng', 'que cantaba'], ['för dig', 'para ti'], ['när', 'cuando'], ['du var liten?”', 'eras chico']],
        es: [['“¿Te acuerdas de', 'kommer du ihåg'], ['la canción', 'sången'], ['que te cantaba', 'som jag brukade sjunga för dig'], ['cuando', 'när'], ['eras chico?”', 'du var liten']],
      },
      {
        sv: [['Dani', 'Dani'], ['hämtade', 'fue a buscar'], ['gitarren', 'la guitarra'], ['och', 'y'], ['provade', 'probó'], ['några ackord.', 'unos acordes']],
        es: [['Dani', 'Dani'], ['fue a buscar', 'gick och hämtade'], ['la guitarra', 'gitarren'], ['y', 'och'], ['probó', 'provade'], ['unos acordes.', 'några ackord']],
      },
      {
        sv: [['Efter', 'después de'], ['ett par', 'un par de'], ['felaktiga toner', 'notas equivocadas'], ['hittade han', 'encontró'], ['melodin.', 'la melodía']],
        es: [['Después de', 'efter'], ['un par de', 'ett par'], ['notas', 'toner'], ['equivocadas,', 'felaktiga'], ['encontró', 'hittade han'], ['la melodía.', 'melodin']],
      },
      {
        sv: [['När', 'cuando'], ['strömmen kom tillbaka', 'volvió la luz'], ['sträckte han sig', 'estiró la mano'], ['efter radion.', 'hacia la radio']],
        es: [['Cuando', 'när'], ['volvió la luz,', 'strömmen kom tillbaka'], ['estiró la mano', 'sträckte han ut handen'], ['hacia', 'mot'], ['la radio.', 'radion']],
      },
      {
        sv: [['”En vers till”,', 'una estrofa más'], ['sa', 'dijo'], ['mormor', 'la abuela'], ['och', 'y'], ['började', 'empezó a'], ['sjunga.', 'cantar']],
        es: [['“Una estrofa', 'en vers'], ['más”,', 'till'], ['dijo', 'sa'], ['la abuela', 'mormor'], ['y', 'och'], ['empezó a', 'började'], ['cantar.', 'sjunga']],
      },
    ],
  },
  {
    id: 'old-photo', title: { sv: 'Den blå dörren', es: 'La puerta azul' }, level: 'A little harder',
    illustrations: [
      { afterSentence: 3, alt: 'Elisa holds a faded photograph of two young girls sitting side by side on stone steps.' },
      { afterSentence: 8, alt: 'Her aunt sits on the steps by the blue door, smiling as Elisa takes her picture.' },
    ],
    lines: [
      {
        sv: [['När', 'cuando'], ['Elisa', 'Elisa'], ['hjälpte', 'ayudaba a'], ['sin moster', 'su tía materna'], ['att flytta', 'a mudarse'], ['hittade hon', 'encontró'], ['ett gammalt foto.', 'una foto antigua']],
        es: [['Mientras', 'medan'], ['Elisa', 'Elisa'], ['ayudaba', 'hjälpte'], ['a su tía', 'sin moster'], ['a mudarse,', 'att flytta'], ['encontró', 'hittade hon'], ['una foto antigua.', 'ett gammalt foto']],
      },
      {
        sv: [['Två flickor', 'dos niñas'], ['satt', 'estaban sentadas'], ['på en trappa', 'en una escalera'], ['bredvid', 'junto a'], ['en trädörr.', 'una puerta de madera']],
        es: [['Dos niñas', 'två flickor'], ['estaban sentadas', 'satt'], ['en una escalera', 'på en trappa'], ['junto a', 'bredvid'], ['una puerta', 'en dörr'], ['de madera.', 'av trä']],
      },
      {
        sv: [['”Du', 'tú'], ['är', 'eres'], ['flickan', 'la niña'], ['till vänster,', 'de la izquierda'], ['eller hur?”', '¿cierto?']],
        es: [['“Tú', 'du'], ['eres', 'är'], ['la niña', 'flickan'], ['de la izquierda,', 'till vänster'], ['¿cierto?”', 'eller hur?']],
      },
      {
        sv: [['”Nej,', 'no'], ['det', 'esa'], ['är', 'es'], ['din mamma.', 'tu mamá']],
        es: [['“No,', 'nej'], ['esa', 'det (flickan där)'], ['es', 'är'], ['tu mamá.', 'din mamma']],
      },
      {
        sv: [['Jag', 'yo'], ['är', 'soy'], ['hon', 'la niña'], ['med flätorna”,', 'de las trenzas'], ['svarade', 'respondió'], ['mostern.', 'su tía']],
        es: [['Yo', 'jag'], ['soy', 'är'], ['la de las trenzas”,', 'hon med flätorna'], ['respondió', 'svarade'], ['su tía.', 'hennes moster']],
      },
      {
        sv: [['Nästa dag', 'al día siguiente'], ['gick de', 'fueron'], ['tillsammans', 'juntas'], ['för att leta efter', 'a buscar'], ['trappan.', 'la escalera']],
        es: [['Al día siguiente', 'nästa dag'], ['fueron juntas', 'gick de tillsammans'], ['a buscar', 'för att leta efter'], ['la escalera.', 'trappan']],
      },
      {
        sv: [['Dörren', 'la puerta'], ['var', 'estaba'], ['blå', 'azul'], ['nu,', 'ahora'], ['men', 'pero'], ['trappstegen', 'los peldaños'], ['såg likadana ut.', 'se veían iguales']],
        es: [['Ahora', 'nu'], ['la puerta', 'dörren'], ['estaba pintada', 'var målad'], ['de azul,', 'blå'], ['pero', 'men'], ['los peldaños', 'trappstegen'], ['se veían iguales.', 'såg likadana ut']],
      },
      {
        sv: [['Mostern', 'su tía'], ['satte sig', 'se sentó'], ['på sin gamla plats', 'en el mismo lugar de antes'], ['och', 'y'], ['Elisa', 'Elisa'], ['tog', 'sacó'], ['en ny bild.', 'una foto nueva']],
        es: [['Su tía', 'hennes moster'], ['se sentó', 'satte sig'], ['en el mismo lugar', 'på samma plats'], ['de antes', 'som förr'], ['y', 'och'], ['Elisa', 'Elisa'], ['sacó', 'tog'], ['una foto nueva.', 'en ny bild']],
      },
    ],
  },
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
