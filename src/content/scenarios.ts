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
    id: 'es-market',
    lang: 'es',
    title: 'The market stall',
    bossName: 'Doña Carmen',
    setting: 'A market stall in Valencia. Doña Carmen has run it for 40 years and suffers no fools.',
    steps: [
      {
        npc: '¡Hola! ¿Qué le pongo?',
        npcVariants: ['¡Buenos días! ¿Qué va a llevar?'],
        hint: "She's asking what to get you.",
        options: [
          { text: 'Un kilo de tomates, por favor.', correct: true, reaction: '¡Marchando! Los mejores tomates del mercado.' },
          { text: 'Tengo treinta años.', correct: false, reaction: 'Enhorabuena, hijo. ¿Pero qué le pongo?' },
          { text: 'Está lloviendo.', correct: false, reaction: '¿Sí? Pues aquí no. ¿Qué va a llevar?' },
        ],
      },
      {
        npc: '¿Algo más?',
        hint: "She's asking if you want anything else.",
        options: [
          { text: 'Sí, dos aguacates, por favor.', correct: true, reaction: 'Estos están perfectos para hoy.' },
          { text: 'Sí, soy de Suecia.', correct: false, reaction: 'Muy bien, sueco. ¿Algo más de fruta?' },
          { text: 'No entiendo nada.', correct: false, reaction: 'Que si quiere ALGO MÁS, hijo.' },
        ],
      },
      {
        npc: '¿Los aguacates los quiere para hoy o para mañana?',
        hint: 'Avocados for today or tomorrow? (Ripeness!)',
        options: [
          { text: 'Para mañana, por favor.', correct: true, reaction: 'Entonces le doy de estos, más duritos.' },
          { text: 'Mañana es viernes.', correct: false, reaction: 'Ya lo sé. ¿Para hoy o para mañana?' },
          { text: 'Quiero pan.', correct: false, reaction: 'Esto es una frutería, cariño.' },
        ],
      },
      {
        npc: 'Son ocho euros con cincuenta.',
        hint: 'Ask if you can pay by card.',
        options: [
          { text: '¿Puedo pagar con tarjeta?', correct: true, reaction: 'Sí, sí, la máquina está aquí.' },
          { text: 'Tengo ocho años.', correct: false, reaction: 'Pues muy alto para tu edad. Ocho cincuenta.' },
          { text: 'La cuenta, por favor.', correct: false, reaction: 'Esto no es un restaurante, hijo.' },
        ],
      },
      {
        npc: 'Aquí tiene. ¡Que tenga buen día!',
        hint: 'Wish her the same back.',
        options: [
          { text: 'Igualmente, ¡gracias!', correct: true, reaction: '¡Qué educado! Vuelva pronto.' },
          { text: '¡Felicidades!', correct: false, reaction: '¿Felicidades de qué? Ande, ande.' },
          { text: '¡Bienvenida!', correct: false, reaction: '¿Bienvenida yo? Si esta es mi casa.' },
        ],
      },
    ],
  },
  {
    // NEEDS NATIVE REVIEW
    id: 'es-cafe',
    lang: 'es',
    title: 'The breakfast café',
    bossName: 'Camarero Paco',
    setting: 'You sit down for breakfast at a café in Madrid. Paco has strong opinions about tostada toppings.',
    steps: [
      {
        npc: '¡Buenos días! ¿Qué le pongo?',
        npcVariants: ['¡Hola! ¿Qué va a tomar?'],
        hint: "He's asking what you'd like to order.",
        options: [
          { text: 'Una tostada con tomate, por favor.', correct: true, reaction: '¡Muy bien! La especialidad de la casa.' },
          { text: 'Tengo mucho sueño.', correct: false, reaction: 'Lo siento, pero eso no está en el menú.' },
          { text: 'Son las nueve.', correct: false, reaction: 'Correcto, pero le pregunté qué quería tomar.' },
        ],
      },
      {
        npc: '¿Para beber?',
        hint: "He's asking what you want to drink.",
        options: [
          { text: 'Un zumo de naranja, por favor.', correct: true, reaction: 'Recién exprimido, marchando.' },
          { text: 'Sí, me gusta el fútbol.', correct: false, reaction: 'A mí también, pero eso no es una bebida.' },
          { text: 'No, gracias, ya he comido.', correct: false, reaction: 'Pero si todavía no le he traído nada...' },
        ],
      },
      {
        npc: '¿El café solo o con leche?',
        hint: 'Black coffee or with milk?',
        options: [
          { text: 'Con leche, por favor.', correct: true, reaction: 'Un cortado, ahora mismo.' },
          { text: 'Sin gluten, por favor.', correct: false, reaction: 'Eso es el pan, no el café.' },
          { text: 'Los dos, por favor.', correct: false, reaction: 'Eso no existe, pero le traigo uno con leche.' },
        ],
      },
      {
        npc: '¿Algo más?',
        hint: 'Anything else, or is that all?',
        options: [
          { text: 'No, eso es todo, gracias.', correct: true, reaction: 'Perfecto, se lo traigo enseguida.' },
          { text: 'Sí, tengo veinte años.', correct: false, reaction: 'Enhorabuena, pero le pregunté si quería algo más.' },
          { text: 'Sí, la cuenta.', correct: false, reaction: 'Todavía no le he traído nada, ¡espere un poco!' },
        ],
      },
      {
        npc: 'Aquí tiene. ¡Que aproveche!',
        hint: 'He wished you a good meal. Just say thank you.',
        options: [
          { text: 'Muchas gracias.', correct: true, reaction: 'A usted. Avíseme si necesita algo más.' },
          { text: '¡Felicidades!', correct: false, reaction: '¿Por qué? Pero gracias, supongo.' },
          { text: 'Lo mismo digo, cocinero.', correct: false, reaction: 'Soy camarero, pero se agradece el detalle.' },
        ],
      },
    ],
  },
  {
    // NEEDS NATIVE REVIEW
    id: 'es-train',
    lang: 'es',
    title: 'The train station',
    bossName: 'Taquillera Trini',
    setting: "You are buying a train ticket at the window in Madrid's Atocha station. Trini has heard every excuse.",
    steps: [
      {
        npc: '¡Hola! ¿A dónde viaja?',
        npcVariants: ['Buenos días, ¿cuál es su destino?'],
        hint: "She's asking your destination.",
        options: [
          { text: 'A Barcelona, por favor.', correct: true, reaction: 'Un billete a Barcelona, un momento.' },
          { text: 'Estoy cansado.', correct: false, reaction: 'Lo siento, pero le pregunté a dónde viaja.' },
          { text: 'Son las tres.', correct: false, reaction: 'Puede ser, pero necesito saber su destino.' },
        ],
      },
      {
        npc: '¿Ida o ida y vuelta?',
        hint: 'One-way or round trip?',
        options: [
          { text: 'Ida y vuelta, por favor.', correct: true, reaction: 'Buena elección, sale más barato.' },
          { text: 'Un café, por favor.', correct: false, reaction: 'Esto es una taquilla, no una cafetería.' },
          { text: 'No, gracias.', correct: false, reaction: 'Necesito un billete o el otro, no un no.' },
        ],
      },
      {
        npc: '¿A qué hora quiere salir?',
        hint: 'What time do you want to leave?',
        options: [
          { text: 'A las cuatro, si es posible.', correct: true, reaction: 'Hay sitio, se lo reservo.' },
          { text: 'No sé dónde vivo.', correct: false, reaction: 'Eso suena preocupante, pero le pregunté por la hora.' },
          { text: 'Ayer.', correct: false, reaction: 'Me temo que no viajamos al pasado.' },
        ],
      },
      {
        npc: '¿Ventanilla o pasillo?',
        hint: 'Window or aisle seat?',
        options: [
          { text: 'Ventanilla, por favor.', correct: true, reaction: 'Perfecto, asiento junto a la ventana.' },
          { text: 'No hablo español.', correct: false, reaction: 'Pues llevamos ya un rato hablando en español.' },
          { text: 'Prefiero ir de pie.', correct: false, reaction: 'En este tren hay asientos para todos, no hace falta.' },
        ],
      },
      {
        npc: 'Son cuarenta y cinco euros. ¡Buen viaje!',
        hint: 'She wished you a good trip. Thank her back.',
        options: [
          { text: 'Muchas gracias, igualmente.', correct: true, reaction: 'Gracias a usted. Andén siete.' },
          { text: 'Tengo cuarenta y cinco años.', correct: false, reaction: 'Qué casualidad con el precio, pero buen viaje.' },
          { text: '¿Dónde está el andén siete?', correct: false, reaction: 'Buena pregunta, ¡pero antes dígame gracias!' },
        ],
      },
    ],
  },
  {
    // NEEDS NATIVE REVIEW
    id: 'es-smalltalk',
    lang: 'es',
    title: 'The taxi ride',
    bossName: 'Taxista Toni',
    setting: 'You hop in a taxi in Valencia. Toni has an opinion about every topic in the world.',
    steps: [
      {
        npc: '¡Buenas! ¿A dónde le llevo?',
        npcVariants: ['Hola, ¿dónde vamos?'],
        hint: "He's asking where you want to go.",
        options: [
          { text: 'Al aeropuerto, por favor.', correct: true, reaction: 'Marchando, veinte minutos más o menos.' },
          { text: 'Tengo hambre.', correct: false, reaction: 'Yo también, pero primero dígame a dónde vamos.' },
          { text: 'Es un día bonito.', correct: false, reaction: 'Lo es, pero necesito saber su destino.' },
        ],
      },
      {
        npc: '¿Es su primera vez en Valencia?',
        hint: 'Is this your first time in Valencia?',
        options: [
          { text: 'No, ya he estado antes.', correct: true, reaction: 'Ah, entonces ya conoce la paella de verdad.' },
          { text: 'Sí, tengo un gato.', correct: false, reaction: 'Qué bien, pero le pregunté sobre Valencia, no sobre gatos.' },
          { text: 'No sé qué hora es.', correct: false, reaction: 'Ni yo tampoco, pero la pregunta era otra.' },
        ],
      },
      {
        npc: '¿Le gusta la paella?',
        hint: 'Do you like paella?',
        options: [
          { text: 'Sí, me encanta.', correct: true, reaction: '¡Así se habla! La mejor está cerca de la playa.' },
          { text: 'No como pescado.', correct: false, reaction: 'La paella valenciana no lleva pescado, tranquilo.' },
          { text: 'Prefiero el fútbol.', correct: false, reaction: 'Eso también está bien, pero le pregunté por la comida.' },
        ],
      },
      {
        npc: '¿Cuánto tiempo se queda en España?',
        hint: 'How long are you staying in Spain?',
        options: [
          { text: 'Una semana, más o menos.', correct: true, reaction: 'Justo para ver lo importante, bien pensado.' },
          { text: 'Tengo treinta años.', correct: false, reaction: 'Enhorabuena, pero le pregunté cuánto tiempo se queda.' },
          { text: 'Nunca me voy.', correct: false, reaction: 'Eso sería un problema con su vuelo de vuelta.' },
        ],
      },
      {
        npc: 'Ya llegamos. Son quince euros. ¡Buen vuelo!',
        hint: "You've arrived. Pay and say thanks.",
        options: [
          { text: 'Gracias, aquí tiene.', correct: true, reaction: 'Gracias a usted, ¡buen viaje!' },
          { text: '¡Felicidades!', correct: false, reaction: '¿Por qué? Pero gracias, oiga.' },
          { text: '¿Dónde está la puerta de embarque?', correct: false, reaction: 'Eso ya no es cosa mía, ¡pero pregunte dentro!' },
        ],
      },
    ],
  },
]
