-- HejHola seed: example sentences, batch 2 (85 words).
-- Same contract as seed_examples.sql: each sentence contains the word
-- exactly as stored so fill-in-the-blank can blank it out. Idempotent.

-- family & people
update public.words w
set sv_example = v.svx, es_example = v.esx
from (values
  ('familj',  'Min familj bor i Sverige.',            'La familia de mi esposa es grande.'),
  ('mamma',   'Min mamma ringer varje dag.',          'Mi mamá cocina muy bien.'),
  ('pappa',   'Min pappa gillar fotboll.',            'Mi papá trabaja mucho.'),
  ('bror',    'Min bror är äldre än jag.',            'El hermano de Ana vive aquí.'),
  ('syster',  'Min syster bor i Madrid.',             'La hermana de Luis es médica.'),
  ('son',     'Deras son går i skolan.',              'El hijo de Marta tiene dos años.'),
  ('dotter',  'Min dotter älskar att läsa.',          'La hija de Pedro canta bien.'),
  ('barn',    'Ett barn leker i parken.',             'El niño duerme ahora.'),
  ('bebis',   'Deras bebis sover hela dagen.',        'El bebé tiene hambre.'),
  ('mormor',  'Min mormor bakar bullar.',             'La abuela cuenta historias.'),
  ('morfar',  'Min morfar fiskar på somrarna.',       'El abuelo lee el periódico.'),
  ('fru',     'Min fru kommer från Spanien.',         'La esposa de Juan es sueca.'),
  ('vän',     'Han är min bästa vän.',                'El amigo de Carlos es simpático.'),
  ('granne',  'Vår granne har en hund.',              'El vecino toca la guitarra.'),
  ('kvinna',  'En kvinna väntar på bussen.',          'La mujer lleva un vestido rojo.'),
  ('man',     'En man läser en bok.',                 'El hombre habla por teléfono.'),
  ('flicka',  'En flicka spelar fotboll.',            'La chica estudia español.'),
  ('pojke',   'En pojke cyklar till skolan.',         'El chico juega al fútbol.'),
  ('kusin',   'Min kusin fyller år idag.',            'El primo de Sara vive en Chile.'),
  ('moster',  'Min moster bor i Göteborg.',           'La tía Rosa hace la mejor tortilla.')
) as v(sv, svx, esx)
where w.sv = v.sv
  and w.pack_id in (select id from public.packs where slug = 'family');

-- travel & city
update public.words w
set sv_example = v.svx, es_example = v.esx
from (values
  ('resa',       'Vår resa börjar imorgon.',                 'El viaje dura tres horas.'),
  ('flygplats',  'Arlanda är en stor flygplats.',            'El aeropuerto está lejos del centro.'),
  ('tåg',        'Vårt tåg går klockan åtta.',               'El tren llega a las nueve.'),
  ('buss',       'Det kommer en buss om fem minuter.',       'El autobús pasa cada diez minutos.'),
  ('bil',        'Vi köpte en ny bil.',                      'El carro es rojo.'),
  ('biljett',    'Jag har en biljett till Göteborg.',        'El boleto cuesta veinte euros.'),
  ('pass',       'Glöm inte ditt pass!',                     'El pasaporte está en la maleta.'),
  ('resväska',   'Min resväska är för tung.',                'La maleta está llena.'),
  ('hotell',     'Vi bor på ett hotell vid stranden.',       'El hotel tiene piscina.'),
  ('karta',      'Jag behöver en karta över staden.',        'El mapa está en el teléfono.'),
  ('stad',       'Stockholm är en vacker stad.',             'La ciudad nunca duerme.'),
  ('land',       'Sverige är ett kallt land.',               'El país tiene playas bonitas.'),
  ('strand',     'Det finns en strand nära hotellet.',       'La playa está llena de gente.'),
  ('berg',       'Vi vandrar upp för ett berg.',             'La montaña tiene nieve.'),
  ('skog',       'Det finns en stor skog bakom huset.',      'El bosque es verde y tranquilo.'),
  ('hav',        'Vi ser ett blått hav från rummet.',        'El mar está tranquilo hoy.'),
  ('gata',       'Vi bor på en lugn gata.',                  'La calle está llena de tiendas.'),
  ('kyrka',      'Det står en gammal kyrka i byn.',          'La iglesia es del siglo doce.'),
  ('museum',     'Vi besöker ett museum imorgon.',           'El museo abre a las diez.'),
  ('restaurang', 'Vi äter på en restaurang ikväll.',         'El restaurante sirve paella.')
) as v(sv, svx, esx)
where w.sv = v.sv
  and w.pack_id in (select id from public.packs where slug = 'travel');

-- common verbs
update public.words w
set sv_example = v.svx, es_example = v.esx
from (values
  ('vara',     'Det är kul att vara här.',              'Quiero ser profesor.'),
  ('ha',       'Alla vill ha semester.',                'Es bueno tener amigos.'),
  ('göra',     'Vad ska vi göra idag?',                 'Tengo mucho que hacer.'),
  ('gå',       'Vi måste gå nu.',                       'Quiero ir a casa.'),
  ('komma',    'Kan du komma imorgon?',                 '¿Puedes venir a la fiesta?'),
  ('se',       'Jag vill se filmen.',                   'Quiero ver el partido.'),
  ('äta',      'Vill du äta middag med oss?',           'Vamos a comer a las dos.'),
  ('dricka',   'Du borde dricka mer vatten.',           'Hay que beber mucha agua.'),
  ('tala',     'Hon kan tala fem språk.',               'Me gusta hablar contigo.'),
  ('lyssna',   'Jag gillar att lyssna på musik.',       'Quiero escuchar esa canción.'),
  ('läsa',     'Hon älskar att läsa böcker.',           'Voy a leer un rato.'),
  ('skriva',   'Jag ska skriva ett brev.',              'Tengo que escribir un correo.'),
  ('sova',     'Barnen måste sova nu.',                 'Quiero dormir ocho horas.'),
  ('arbeta',   'Han börjar arbeta klockan sju.',        'No quiero trabajar el domingo.'),
  ('köpa',     'Vi ska köpa mat ikväll.',               'Voy a comprar pan.'),
  ('ge',       'Kan du ge mig saltet?',                 'Te voy a dar un regalo.'),
  ('behöva',   'Vi kommer att behöva hjälp.',           'Vas a necesitar una chaqueta.'),
  ('hjälpa',   'Kan du hjälpa mig?',                    'Te puedo ayudar mañana.'),
  ('öppna',    'Kan du öppna fönstret?',                '¿Puedes abrir la puerta?'),
  ('stänga',   'Glöm inte att stänga dörren.',          'Hay que cerrar la tienda.'),
  ('börja',    'Filmen ska börja nu.',                  'La clase va a empezar.'),
  ('spela',    'Vi kan spela kort ikväll.',             'Me gusta jugar al fútbol.'),
  ('springa',  'Jag brukar springa på morgonen.',       'Voy a correr en el parque.'),
  ('laga mat', 'Jag älskar att laga mat.',              'Mi esposa sabe cocinar muy bien.'),
  ('vänta',    'Du måste vänta här.',                   'Vamos a esperar el autobús.')
) as v(sv, svx, esx)
where w.sv = v.sv
  and w.pack_id in (select id from public.packs where slug = 'common-verbs');

-- adjectives (Swedish sentences use en-word subjects so the stored base
-- form appears unchanged; Spanish sentences use masculine subjects)
update public.words w
set sv_example = v.svx, es_example = v.esx
from (values
  ('stor',     'Bilen är stor.',                        'El problema no es tan grande.'),
  ('liten',    'Vi bor i en liten lägenhet.',           'El pueblo es pequeño.'),
  ('bra',      'Filmen var riktigt bra.',               'El pan está muy bueno.'),
  ('dålig',    'Filmen var ganska dålig.',              'El tiempo está malo hoy.'),
  ('ny',       'Jag behöver en ny telefon.',            'El carro es nuevo.'),
  ('gammal',   'Han har en gammal bil.',                'El hotel es viejo pero bonito.'),
  ('ung',      'Hon är för ung för att köra.',          'El médico es muy joven.'),
  ('snabb',    'Hästen är snabb.',                      'El tren es muy rápido.'),
  ('långsam',  'Bussen är långsam idag.',               'El internet está lento.'),
  ('varm',     'Soppan är varm.',                       'El café está caliente.'),
  ('kall',     'Vintern är kall i Sverige.',            'El suelo está frío.'),
  ('lätt',     'Svenska är inte alltid lätt.',          'El examen es fácil.'),
  ('svår',     'Uppgiften är svår.',                    'El español no es tan difícil.'),
  ('vacker',   'Utsikten är vacker.',                   'El lago es hermoso.'),
  ('glad',     'Hon är alltid glad.',                   'Estoy muy feliz hoy.'),
  ('trött',    'Jag är trött efter jobbet.',            'Estoy cansado, me voy a dormir.'),
  ('stark',    'Han är stark som en björn.',            'El café está muy fuerte.'),
  ('dyr',      'Restaurangen är dyr.',                  'El hotel es demasiado caro.'),
  ('billig',   'Bussen är billig.',                     'El mercado es barato.'),
  ('viktig',   'Den här matchen är viktig.',            'La familia es importante.')
) as v(sv, svx, esx)
where w.sv = v.sv
  and w.pack_id in (select id from public.packs where slug = 'adjectives');
