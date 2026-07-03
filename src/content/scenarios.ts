import type { Language } from '../lib/types'

// Conversation Boss Fight content. Each scenario is a scripted dialogue
// tree: the NPC ("boss") speaks a line, the player picks the best of 3
// replies. Distractors are grammatical and plausible-sounding but wrong
// in context; reactions carry personality so wrong answers still teach.

export interface ScenarioOption {
  text: string // reply in target language
  correct: boolean
  reaction?: string // NPC's reaction line (target language)
}

export interface ScenarioStep {
  npc: string // NPC line, target language
  npcVariants?: string[] // optional alternates; one picked at random per playthrough
  hint?: string // English nudge, revealed only on request
  options: ScenarioOption[]
}

export interface Scenario {
  id: string
  lang: Language
  title: string
  bossName: string
  setting: string
  steps: ScenarioStep[]
}

export const SCENARIOS: Scenario[] = [
  // ---------- Swedish ----------
  {
    id: 'sv-cafe',
    lang: 'sv',
    title: 'The café',
    bossName: 'Barista Berit',
    setting: 'You walk into a busy café in Sundsvall. Berit has seen everything.',
    steps: [
      {
        npc: 'Hej! Vad vill du beställa?',
        npcVariants: ['Hej hej! Vad får det vara?'],
        hint: "She's asking what you want to order.",
        options: [
          { text: 'En kaffe med mjölk, tack.', correct: true, reaction: 'En kaffe, det fixar vi!' },
          { text: 'Jag bor i Spanien.', correct: false, reaction: 'Vad trevligt... men vad vill du beställa?' },
          { text: 'Det är måndag idag.', correct: false, reaction: 'Ja... det är det. Vill du beställa något?' },
        ],
      },
      {
        npc: 'Vill du ha något att äta också?',
        hint: "She's offering food. Say yes to a cinnamon bun.",
        options: [
          { text: 'Ja, en kanelbulle, tack.', correct: true, reaction: 'Bra val, de är nybakade!' },
          { text: 'Nej, jag heter Maria.', correct: false, reaction: 'Kul att träffas, Maria. Men något att äta?' },
          { text: 'Ja, klockan är tre.', correct: false, reaction: '...jag frågade om mat.' },
        ],
      },
      {
        npc: 'Ska du äta här eller ta med?',
        hint: 'Eat here, or take away?',
        options: [
          { text: 'Jag äter här, tack.', correct: true, reaction: 'Perfekt, sätt dig var du vill.' },
          { text: 'Jag tar bussen.', correct: false, reaction: 'Okej? Men bullen då, här eller ta med?' },
          { text: 'Ja tack.', correct: false, reaction: 'Det var en antingen-eller-fråga...' },
        ],
      },
      {
        npc: 'Det blir 65 kronor.',
        hint: 'Time to pay. Ask if card works.',
        options: [
          { text: 'Kan jag betala med kort?', correct: true, reaction: 'Självklart, blipp bara.' },
          { text: 'Jag är 65 år gammal.', correct: false, reaction: 'Grattis? Det blir ändå 65 kronor.' },
          { text: 'Nej tack.', correct: false, reaction: 'Du måste nog betala i alla fall...' },
        ],
      },
      {
        npc: 'Här är din kaffe och bulle. Ha en bra dag!',
        hint: 'She wished you a nice day. Wish her the same.',
        options: [
          { text: 'Tack, detsamma!', correct: true, reaction: 'Vilken artig kund. Kom tillbaka snart!' },
          { text: 'Grattis!', correct: false, reaction: '...tack? Nästa!' },
          { text: 'Välkommen!', correct: false, reaction: 'Det är väl jag som ska säga det.' },
        ],
      },
    ],
  },
  {
    // NEEDS NATIVE REVIEW
    id: 'sv-grocery',
    lang: 'sv',
    title: 'The grocery store',
    bossName: 'Kassören Kent',
    setting: 'You are checking out at ICA with a basket of groceries. Kent scans fast and talks faster.',
    steps: [
      {
        npc: 'Hej! Har du ICA-kort?',
        npcVariants: ['Hej! Har du något kundkort?'],
        hint: "He's asking if you have a loyalty card.",
        options: [
          { text: 'Nej, det har jag inte.', correct: true, reaction: 'Ingen fara, vill du skaffa ett?' },
          { text: 'Ja tack, en kaffe.', correct: false, reaction: 'Det här är en kassa, inte ett café.' },
          { text: 'Jag heter Kent.', correct: false, reaction: 'Nej, det är faktiskt jag som heter Kent.' },
        ],
      },
      {
        npc: 'Vill du ha en påse?',
        hint: "He's asking if you want a bag.",
        options: [
          { text: 'Ja, en papperspåse, tack.', correct: true, reaction: 'En krona extra, den kommer på notan.' },
          { text: 'Nej, jag är inte hungrig.', correct: false, reaction: 'Jag frågade om en påse, inte om mat.' },
          { text: 'Jag bor i Stockholm.', correct: false, reaction: 'Trevligt att veta. Men vill du ha en påse?' },
        ],
      },
      {
        npc: 'Det blir 342 kronor.',
        hint: 'Time to pay. Ask if card works.',
        options: [
          { text: 'Kan jag betala med kort?', correct: true, reaction: 'Javisst, för in det när du vill.' },
          { text: 'Det var länge sedan.', correct: false, reaction: 'Va? Det blir 342 kronor, upprepar jag.' },
          { text: 'Jag vet inte.', correct: false, reaction: 'Det behöver du inte veta, men betala måste du.' },
        ],
      },
      {
        npc: 'Vill du ha kvittot i påsen?',
        hint: "He's asking if the receipt should go in the bag.",
        options: [
          { text: 'Ja, det är bra, tack.', correct: true, reaction: 'Varsågod, allt är klart.' },
          { text: 'Nej, jag äter det.', correct: false, reaction: '...det var inte riktigt tanken, men okej.' },
          { text: 'Jag har redan ett kvitto.', correct: false, reaction: 'Det här är ett nytt kvitto, för det här köpet.' },
        ],
      },
      {
        npc: 'Ha en trevlig dag!',
        hint: 'He wished you a nice day. Wish him the same.',
        options: [
          { text: 'Tack, detsamma!', correct: true, reaction: 'Tack själv, välkommen åter!' },
          { text: 'Grattis på födelsedagen!', correct: false, reaction: 'Det är inte min födelsedag, men tack ändå.' },
          { text: 'Hej då, jag heter också Kent.', correct: false, reaction: 'Vilken slump. Hej då!' },
        ],
      },
    ],
  },
  {
    // NEEDS NATIVE REVIEW
    id: 'sv-train',
    lang: 'sv',
    title: 'The train station',
    bossName: 'Konduktören Kerstin',
    setting: 'You are at the ticket counter at Stockholm Centralstation. Kerstin has punched tickets for thirty years.',
    steps: [
      {
        npc: 'Hej! Vart ska du åka?',
        npcVariants: ['God dag! Vart är resan?'],
        hint: "She's asking your destination.",
        options: [
          { text: 'Till Göteborg, tack.', correct: true, reaction: 'En biljett till Göteborg, kommer direkt.' },
          { text: 'Jag är trött.', correct: false, reaction: 'Det förstår jag, men vart ska du åka?' },
          { text: 'Klockan är två.', correct: false, reaction: 'Ja, det stämmer nog. Men vart ska du?' },
        ],
      },
      {
        npc: 'Enkel biljett eller tur och retur?',
        hint: 'One-way or round trip?',
        options: [
          { text: 'Tur och retur, tack.', correct: true, reaction: 'Bra val, det är billigare så.' },
          { text: 'En kaffe, tack.', correct: false, reaction: 'Det här är en biljettlucka, inte ett café.' },
          { text: 'Nej tack.', correct: false, reaction: 'Det var en fråga om biljett, inte ett ja-eller-nej.' },
        ],
      },
      {
        npc: 'Vilken tid vill du åka?',
        hint: 'What time do you want to travel?',
        options: [
          { text: 'Klockan tre, om det går.', correct: true, reaction: 'Det finns plats, jag bokar det.' },
          { text: 'Jag vet inte var jag bor.', correct: false, reaction: 'Det låter oroväckande, men jag frågade om tid.' },
          { text: 'Igår.', correct: false, reaction: 'Tyvärr kan vi inte resa bakåt i tiden här.' },
        ],
      },
      {
        npc: 'Vill du sitta i tyst vagn?',
        hint: 'Quiet carriage, yes or no?',
        options: [
          { text: 'Ja, gärna.', correct: true, reaction: 'Bra, jag bokar en plats i tyst vagn.' },
          { text: 'Nej, jag vill sjunga hela vägen.', correct: false, reaction: 'Det avråder jag nog starkt ifrån.' },
          { text: 'Jag pratar inte svenska.', correct: false, reaction: 'Du pratar ju svenska med mig just nu.' },
        ],
      },
      {
        npc: 'Det blir 620 kronor. Ha en trevlig resa!',
        hint: 'She wished you a good trip. Thank her.',
        options: [
          { text: 'Tack så mycket!', correct: true, reaction: 'Varsågod, tåget går från spår sju.' },
          { text: 'Jag är 620 år gammal.', correct: false, reaction: 'Det låter osannolikt, men trevlig resa.' },
          { text: 'Var ligger spår sju?', correct: false, reaction: 'Bra fråga, men säg tack först.' },
        ],
      },
    ],
  },
  {
    // NEEDS NATIVE REVIEW
    id: 'sv-smalltalk',
    lang: 'sv',
    title: 'The laundry room',
    bossName: 'Grannen Gösta',
    setting: 'You run into your neighbor Gösta in the shared laundry room. He has opinions about everything.',
    steps: [
      {
        npc: 'Oj, hej! Bor du på tvåan?',
        npcVariants: ['Hej hej! Är du ny i huset?'],
        hint: "He's asking if you live on the second floor / are new.",
        options: [
          { text: 'Ja, jag flyttade in i somras.', correct: true, reaction: 'Åh, då är vi grannar! Trevligt att träffas.' },
          { text: 'Nej, jag tvättar bara kläder.', correct: false, reaction: 'Det förstod jag, men bor du här i huset?' },
          { text: 'Jag heter Gösta.', correct: false, reaction: 'Nej, det är ju jag som heter Gösta.' },
        ],
      },
      {
        npc: 'Vilket väder, va?',
        hint: "Classic small talk: he's commenting on the weather.",
        options: [
          { text: 'Ja, det är fint idag.', correct: true, reaction: 'Äntligen sol, sa jag ju till Britt-Marie igår.' },
          { text: 'Jag gillar inte tvättmaskiner.', correct: false, reaction: 'Det var inte riktigt frågan, men okej.' },
          { text: 'Klockan är fyra.', correct: false, reaction: 'Jaha. Men vad tycker du om vädret?' },
        ],
      },
      {
        npc: 'Har du provat den nya pizzerian på hörnet?',
        hint: "He's asking if you've tried the new pizza place.",
        options: [
          { text: 'Nej, inte än. Är den bra?', correct: true, reaction: 'Jättebra! Beställ kalzone, tacka mig sen.' },
          { text: 'Jag är allergisk mot ost.', correct: false, reaction: 'Ledsen att höra det, men frågan var om du provat den.' },
          { text: 'Ja, jag jobbar där.', correct: false, reaction: 'Jaså? Vilken slump, det visste jag inte!' },
        ],
      },
      {
        npc: 'Ska du också på gårdsfesten på lördag?',
        hint: 'The courtyard party on Saturday. Are you going?',
        options: [
          { text: 'Ja, det ska jag!', correct: true, reaction: 'Härligt, jag tar med min berömda potatissallad.' },
          { text: 'Vad är en gårdsfest?', correct: false, reaction: 'Det är festen på lördag, den jag precis frågade om.' },
          { text: 'Nej, jag hatar fester.', correct: false, reaction: 'Aha. Jag säger inget mer om det, då.' },
        ],
      },
      {
        npc: 'Trevligt att prata med dig! Vi ses på lördag.',
        hint: "He's wrapping up the chat. Say something friendly back.",
        options: [
          { text: 'Detsamma, vi ses då!', correct: true, reaction: 'Toppen, ha en bra dag så länge!' },
          { text: 'Jag måste tvätta nu.', correct: false, reaction: 'Det gör du väl ändå, men okej, hej då.' },
          { text: 'Jag vet inte vem du är.', correct: false, reaction: 'Vi har ju pratat i fem minuter nu...' },
        ],
      },
    ],
  },

  // ---------- Spanish ----------
  {
    // NEEDS NATIVE REVIEW (Chilean)
    id: 'es-market',
    lang: 'es',
    title: 'The feria',
    bossName: 'Doña Carmen',
    setting: 'A Sunday feria in Valparaíso. Doña Carmen has run her fruit stall for 40 years and calls everyone caserito.',
    steps: [
      {
        npc: '¡Hola, caserito! ¿Qué le doy?',
        npcVariants: ['¡Buenos días! ¿Qué va a llevar, caserito?'],
        hint: "She's asking what to get you. (Caserito = what feria vendors call their regulars.)",
        options: [
          { text: 'Un kilo de tomates, por favor.', correct: true, reaction: '¡Al tiro! Los más ricos de la feria.' },
          { text: 'Tengo treinta años.', correct: false, reaction: 'Felicidades, hijo. ¿Pero qué le doy?' },
          { text: 'Está lloviendo.', correct: false, reaction: '¿Ah sí? Aquí no po. ¿Qué va a llevar?' },
        ],
      },
      {
        npc: '¿Algo más?',
        hint: "She's asking if you want anything else.",
        options: [
          { text: 'Sí, dos paltas, por favor.', correct: true, reaction: 'Estas están perfectas, blanditas.' },
          { text: 'Sí, soy de Suecia.', correct: false, reaction: 'Qué bueno, sueco. ¿Y de fruta, algo más?' },
          { text: 'No entiendo nada.', correct: false, reaction: 'Que si quiere ALGO MÁS, mi amor.' },
        ],
      },
      {
        npc: '¿Las paltas las quiere para hoy o para mañana?',
        hint: 'Avocados for today or tomorrow? (Ripeness!)',
        options: [
          { text: 'Para mañana, por favor.', correct: true, reaction: 'Entonces le doy de las más duritas.' },
          { text: 'Mañana es viernes.', correct: false, reaction: 'Ya lo sé po. ¿Para hoy o para mañana?' },
          { text: 'Quiero pan.', correct: false, reaction: 'Para eso está la amasandería de la esquina, cariño.' },
        ],
      },
      {
        npc: 'Son tres mil quinientos pesos.',
        hint: 'Ask if you can pay by card.',
        options: [
          { text: '¿Puedo pagar con tarjeta?', correct: true, reaction: 'Sí, sí, tengo maquinita.' },
          { text: 'Tengo tres mil años.', correct: false, reaction: 'Se ve joven para su edad. Tres mil quinientos.' },
          { text: 'La cuenta, por favor.', correct: false, reaction: 'Esto no es un restaurante, mi amor.' },
        ],
      },
      {
        npc: 'Aquí tiene. ¡Que le vaya bien!',
        hint: 'Wish her the same back.',
        options: [
          { text: 'Igualmente, ¡gracias!', correct: true, reaction: '¡Qué amable! Vuelva el otro domingo.' },
          { text: '¡Felicidades!', correct: false, reaction: '¿Felicidades de qué? Ya po, que le vaya bien.' },
          { text: '¡Bienvenida!', correct: false, reaction: '¿Bienvenida yo? Si aquí vivo, mi amor.' },
        ],
      },
    ],
  },
  {
    // NEEDS NATIVE REVIEW (Chilean)
    id: 'es-cafe',
    lang: 'es',
    title: 'The breakfast café',
    bossName: 'Garzón Paco',
    setting: 'Breakfast at a café in Santiago. Paco the garzón takes marraqueta very seriously.',
    steps: [
      {
        npc: '¡Buenos días! ¿Qué va a servirse?',
        npcVariants: ['¡Hola! ¿Qué le traigo?'],
        hint: "He's asking what you'd like to order. (Marraqueta is the classic Chilean bread.)",
        options: [
          { text: 'Una marraqueta con palta, por favor.', correct: true, reaction: '¡Buena elección! Recién horneada.' },
          { text: 'Tengo mucho sueño.', correct: false, reaction: 'Para eso está el café, pero pida algo po.' },
          { text: 'Son las nueve.', correct: false, reaction: 'Sí, correcto. ¿Pero qué le traigo?' },
        ],
      },
      {
        npc: '¿Y para tomar?',
        hint: "He's asking what you want to drink.",
        options: [
          { text: 'Un jugo de naranja, por favor.', correct: true, reaction: 'Natural, recién exprimido.' },
          { text: 'Sí, me gusta el fútbol.', correct: false, reaction: 'A mí también, pero eso no se toma.' },
          { text: 'No, gracias, ya comí.', correct: false, reaction: 'Pero si todavía no le traigo nada...' },
        ],
      },
      {
        npc: '¿El café lo quiere solo o con leche?',
        hint: 'Black coffee or with milk?',
        options: [
          { text: 'Con leche, por favor.', correct: true, reaction: 'Un cortado entonces, al tiro.' },
          { text: 'Sin gluten, por favor.', correct: false, reaction: 'Eso es el pan, no el café.' },
          { text: 'Los dos, por favor.', correct: false, reaction: 'Eso no existe, pero le traigo uno con leche.' },
        ],
      },
      {
        npc: '¿Algo más?',
        hint: 'Anything else, or is that all?',
        options: [
          { text: 'No, eso es todo, gracias.', correct: true, reaction: 'Perfecto, se lo traigo enseguida.' },
          { text: 'Sí, tengo veinte años.', correct: false, reaction: 'Felicidades, ¿pero algo más para servirse?' },
          { text: 'Sí, la cuenta.', correct: false, reaction: '¡Pero si no le he traído nada todavía!' },
        ],
      },
      {
        npc: 'Aquí tiene. ¡Que aproveche!',
        hint: 'He wished you a good meal. Just say thank you.',
        options: [
          { text: 'Muchas gracias.', correct: true, reaction: 'De nada. Cualquier cosa me avisa.' },
          { text: '¡Felicidades!', correct: false, reaction: '¿Por qué? Pero gracias igual.' },
          { text: 'Lo mismo digo, cocinero.', correct: false, reaction: 'Soy garzón, pero se agradece.' },
        ],
      },
    ],
  },
  {
    // NEEDS NATIVE REVIEW (Chilean)
    id: 'es-train',
    lang: 'es',
    title: 'The bus terminal',
    bossName: 'Boletera Trini',
    setting: "The ticket window at Santiago's bus terminal. Trini has heard every excuse for a missed bus.",
    steps: [
      {
        npc: '¡Hola! ¿Para dónde va?',
        npcVariants: ['Buenos días, ¿cuál es su destino?'],
        hint: "She's asking your destination.",
        options: [
          { text: 'A Valparaíso, por favor.', correct: true, reaction: 'Un pasaje a Valpo, un momento.' },
          { text: 'Estoy cansado.', correct: false, reaction: 'Lo siento, pero le pregunté para dónde va.' },
          { text: 'Son las tres.', correct: false, reaction: 'Puede ser, pero necesito su destino.' },
        ],
      },
      {
        npc: '¿Ida o ida y vuelta?',
        hint: 'One-way or round trip?',
        options: [
          { text: 'Ida y vuelta, por favor.', correct: true, reaction: 'Buena elección, sale más barato.' },
          { text: 'Un café, por favor.', correct: false, reaction: 'Esto es una boletería, no un café.' },
          { text: 'No, gracias.', correct: false, reaction: 'Necesito uno o el otro, no un no.' },
        ],
      },
      {
        npc: '¿A qué hora quiere salir?',
        hint: 'What time do you want to leave?',
        options: [
          { text: 'A las cuatro, si es posible.', correct: true, reaction: 'Hay asientos, se lo reservo.' },
          { text: 'No sé dónde vivo.', correct: false, reaction: 'Qué preocupante, pero le pregunté la hora.' },
          { text: 'Ayer.', correct: false, reaction: 'Los buses al pasado no salen de este terminal.' },
        ],
      },
      {
        npc: '¿Ventana o pasillo?',
        hint: 'Window or aisle seat?',
        options: [
          { text: 'Ventana, por favor.', correct: true, reaction: 'Perfecto, va a ver todo el camino.' },
          { text: 'No hablo español.', correct: false, reaction: 'Llevamos un buen rato hablando español po.' },
          { text: 'Prefiero ir de pie.', correct: false, reaction: 'En este bus todos van sentados, tranquilo.' },
        ],
      },
      {
        npc: 'Son ocho mil pesos. ¡Buen viaje!',
        hint: 'She wished you a good trip. Thank her back.',
        options: [
          { text: 'Muchas gracias, igualmente.', correct: true, reaction: 'Gracias a usted. Andén cinco.' },
          { text: 'Tengo ocho mil años.', correct: false, reaction: 'Qué coincidencia con el precio. Buen viaje.' },
          { text: '¿Dónde está el andén cinco?', correct: false, reaction: 'Buena pregunta, ¡pero primero un gracias!' },
        ],
      },
    ],
  },
  {
    // NEEDS NATIVE REVIEW (Chilean)
    id: 'es-smalltalk',
    lang: 'es',
    title: 'The taxi ride',
    bossName: 'Taxista Toni',
    setting: 'A taxi in Santiago. Toni has an opinion about every topic in Chile.',
    steps: [
      {
        npc: '¡Buenas! ¿Para dónde vamos?',
        npcVariants: ['Hola, ¿a dónde lo llevo?'],
        hint: "He's asking where you want to go.",
        options: [
          { text: 'Al aeropuerto, por favor.', correct: true, reaction: 'Ya po, veinte minutos más o menos.' },
          { text: 'Tengo hambre.', correct: false, reaction: 'Yo también, pero primero el destino.' },
          { text: 'Es un día bonito.', correct: false, reaction: 'Sí, ¿pero para dónde vamos?' },
        ],
      },
      {
        npc: '¿Primera vez en Chile?',
        hint: 'Is this your first time in Chile?',
        options: [
          { text: 'No, ya he estado antes.', correct: true, reaction: 'Ah, ¿y conoce Valpo? Tiene que ir.' },
          { text: 'Sí, tengo un gato.', correct: false, reaction: 'Qué bueno, pero le pregunté por Chile, no por gatos.' },
          { text: 'No sé qué hora es.', correct: false, reaction: 'Yo tampoco, pero la pregunta era otra.' },
        ],
      },
      {
        npc: '¿Le gustan los completos?',
        hint: 'Completos are Chilean hot dogs. Say you love them.',
        options: [
          { text: 'Sí, me encantan.', correct: true, reaction: '¡Así se habla! El completo italiano es el mejor.' },
          { text: 'No como pescado.', correct: false, reaction: 'El completo no lleva pescado, tranquilo.' },
          { text: 'Prefiero el fútbol.', correct: false, reaction: 'También, pero le pregunté por comida po.' },
        ],
      },
      {
        npc: '¿Cuánto tiempo se queda en Chile?',
        hint: 'How long are you staying in Chile?',
        options: [
          { text: 'Una semana, más o menos.', correct: true, reaction: 'Justito para lo importante, bien pensado.' },
          { text: 'Tengo treinta años.', correct: false, reaction: 'Felicidades, pero le pregunté cuánto se queda.' },
          { text: 'Nunca me voy.', correct: false, reaction: 'Eso sería un problema con su vuelo po.' },
        ],
      },
      {
        npc: 'Ya llegamos. Son doce mil pesos. ¡Buen vuelo!',
        hint: "You've arrived. Pay and say thanks.",
        options: [
          { text: 'Gracias, aquí tiene.', correct: true, reaction: 'Gracias a usted, ¡que le vaya bien!' },
          { text: '¡Felicidades!', correct: false, reaction: '¿De qué? Pero gracias, oiga.' },
          { text: '¿Dónde está la puerta de embarque?', correct: false, reaction: 'Eso ya no es mi pega, ¡pregunte adentro!' },
        ],
      },
    ],
  },
]
