-- HejHola seed: Level 1 curated packs.
-- Idempotent: safe to run more than once.
-- Spanish leans neutral/Latin American (jugo, papa). Edit rows to match your household's Spanish.

insert into public.packs (slug, name, category, level) values
  ('greetings',  'Greetings & politeness', 'greetings', 1),
  ('numbers',    'Numbers',                'numbers',   1),
  ('time-dates', 'Time & dates',           'time',      1),
  ('food-drink', 'Food & drink',           'food',      1),
  ('family',     'Family & people',        'family',    1),
  ('home',       'At home',                'home',      1)
on conflict (slug) do nothing;

with p as (select id from public.packs where slug = 'greetings')
insert into public.words (pack_id, sv, es)
select p.id, v.sv, v.es from p, (values
  ('hej', 'hola'),
  ('god morgon', 'buenos días'),
  ('god eftermiddag', 'buenas tardes'),
  ('god natt', 'buenas noches'),
  ('hej då', 'adiós'),
  ('vi ses', 'nos vemos'),
  ('tack', 'gracias'),
  ('tack så mycket', 'muchas gracias'),
  ('varsågod', 'de nada'),
  ('snälla', 'por favor'),
  ('ursäkta', 'perdón'),
  ('förlåt', 'lo siento'),
  ('ja', 'sí'),
  ('nej', 'no'),
  ('kanske', 'quizás'),
  ('välkommen', 'bienvenido'),
  ('hur mår du?', '¿cómo estás?'),
  ('jag mår bra', 'estoy bien'),
  ('vad heter du?', '¿cómo te llamas?'),
  ('jag heter', 'me llamo'),
  ('trevligt att träffas', 'mucho gusto'),
  ('var kommer du ifrån?', '¿de dónde eres?'),
  ('jag förstår', 'entiendo'),
  ('jag förstår inte', 'no entiendo'),
  ('kan du upprepa?', '¿puedes repetir?'),
  ('jag vet inte', 'no sé'),
  ('hjälp', 'ayuda'),
  ('självklart', 'por supuesto'),
  ('ingen fara', 'no pasa nada'),
  ('lycka till', 'buena suerte'),
  ('grattis', 'felicidades'),
  ('skål', 'salud')
) as v(sv, es)
on conflict (pack_id, sv, es) do nothing;

with p as (select id from public.packs where slug = 'numbers')
insert into public.words (pack_id, sv, es)
select p.id, v.sv, v.es from p, (values
  ('noll', 'cero'),
  ('ett', 'uno'),
  ('två', 'dos'),
  ('tre', 'tres'),
  ('fyra', 'cuatro'),
  ('fem', 'cinco'),
  ('sex', 'seis'),
  ('sju', 'siete'),
  ('åtta', 'ocho'),
  ('nio', 'nueve'),
  ('tio', 'diez'),
  ('elva', 'once'),
  ('tolv', 'doce'),
  ('tretton', 'trece'),
  ('fjorton', 'catorce'),
  ('femton', 'quince'),
  ('sexton', 'dieciséis'),
  ('sjutton', 'diecisiete'),
  ('arton', 'dieciocho'),
  ('nitton', 'diecinueve'),
  ('tjugo', 'veinte'),
  ('trettio', 'treinta'),
  ('fyrtio', 'cuarenta'),
  ('femtio', 'cincuenta'),
  ('sextio', 'sesenta'),
  ('sjuttio', 'setenta'),
  ('åttio', 'ochenta'),
  ('nittio', 'noventa'),
  ('hundra', 'cien'),
  ('tusen', 'mil')
) as v(sv, es)
on conflict (pack_id, sv, es) do nothing;

with p as (select id from public.packs where slug = 'time-dates')
insert into public.words (pack_id, sv, es)
select p.id, v.sv, v.es from p, (values
  ('idag', 'hoy'),
  ('imorgon', 'mañana'),
  ('igår', 'ayer'),
  ('nu', 'ahora'),
  ('senare', 'más tarde'),
  ('tidigt', 'temprano'),
  ('sent', 'tarde'),
  ('dag', 'el día'),
  ('natt', 'la noche'),
  ('morgon', 'la mañana'),
  ('eftermiddag', 'la tarde'),
  ('vecka', 'la semana'),
  ('månad', 'el mes'),
  ('år', 'el año'),
  ('timme', 'la hora'),
  ('minut', 'el minuto'),
  ('måndag', 'lunes'),
  ('tisdag', 'martes'),
  ('onsdag', 'miércoles'),
  ('torsdag', 'jueves'),
  ('fredag', 'viernes'),
  ('lördag', 'sábado'),
  ('söndag', 'domingo'),
  ('helg', 'el fin de semana'),
  ('vår', 'la primavera'),
  ('sommar', 'el verano'),
  ('höst', 'el otoño'),
  ('vinter', 'el invierno'),
  ('alltid', 'siempre'),
  ('aldrig', 'nunca'),
  ('ibland', 'a veces'),
  ('ofta', 'a menudo')
) as v(sv, es)
on conflict (pack_id, sv, es) do nothing;

with p as (select id from public.packs where slug = 'food-drink')
insert into public.words (pack_id, sv, es)
select p.id, v.sv, v.es from p, (values
  ('mat', 'la comida'),
  ('vatten', 'el agua'),
  ('kaffe', 'el café'),
  ('te', 'el té'),
  ('mjölk', 'la leche'),
  ('öl', 'la cerveza'),
  ('vin', 'el vino'),
  ('juice', 'el jugo'),
  ('bröd', 'el pan'),
  ('ost', 'el queso'),
  ('ägg', 'el huevo'),
  ('smör', 'la mantequilla'),
  ('socker', 'el azúcar'),
  ('salt', 'la sal'),
  ('peppar', 'la pimienta'),
  ('kött', 'la carne'),
  ('kyckling', 'el pollo'),
  ('fisk', 'el pescado'),
  ('ris', 'el arroz'),
  ('potatis', 'la papa'),
  ('grönsak', 'la verdura'),
  ('frukt', 'la fruta'),
  ('äpple', 'la manzana'),
  ('apelsin', 'la naranja'),
  ('banan', 'el plátano'),
  ('jordgubbe', 'la fresa'),
  ('tomat', 'el tomate'),
  ('lök', 'la cebolla'),
  ('vitlök', 'el ajo'),
  ('soppa', 'la sopa'),
  ('sallad', 'la ensalada'),
  ('glass', 'el helado'),
  ('kaka', 'el pastel'),
  ('choklad', 'el chocolate'),
  ('frukost', 'el desayuno'),
  ('lunch', 'el almuerzo'),
  ('middag', 'la cena'),
  ('jag är hungrig', 'tengo hambre'),
  ('jag är törstig', 'tengo sed'),
  ('utsökt', 'delicioso'),
  ('notan, tack', 'la cuenta, por favor')
) as v(sv, es)
on conflict (pack_id, sv, es) do nothing;

with p as (select id from public.packs where slug = 'family')
insert into public.words (pack_id, sv, es)
select p.id, v.sv, v.es from p, (values
  ('familj', 'la familia'),
  ('mamma', 'mamá'),
  ('pappa', 'papá'),
  ('föräldrar', 'los padres'),
  ('bror', 'el hermano'),
  ('syster', 'la hermana'),
  ('son', 'el hijo'),
  ('dotter', 'la hija'),
  ('barn', 'el niño'),
  ('bebis', 'el bebé'),
  ('mormor', 'la abuela'),
  ('morfar', 'el abuelo'),
  ('make', 'el esposo'),
  ('fru', 'la esposa'),
  ('pojkvän', 'el novio'),
  ('flickvän', 'la novia'),
  ('vän', 'el amigo'),
  ('granne', 'el vecino'),
  ('kvinna', 'la mujer'),
  ('man', 'el hombre'),
  ('flicka', 'la chica'),
  ('pojke', 'el chico'),
  ('person', 'la persona'),
  ('folk', 'la gente'),
  ('kusin', 'el primo'),
  ('moster', 'la tía'),
  ('morbror', 'el tío')
) as v(sv, es)
on conflict (pack_id, sv, es) do nothing;

with p as (select id from public.packs where slug = 'home')
insert into public.words (pack_id, sv, es)
select p.id, v.sv, v.es from p, (values
  ('hus', 'la casa'),
  ('lägenhet', 'el apartamento'),
  ('rum', 'la habitación'),
  ('kök', 'la cocina'),
  ('badrum', 'el baño'),
  ('sovrum', 'el dormitorio'),
  ('vardagsrum', 'la sala'),
  ('dörr', 'la puerta'),
  ('fönster', 'la ventana'),
  ('golv', 'el suelo'),
  ('tak', 'el techo'),
  ('vägg', 'la pared'),
  ('bord', 'la mesa'),
  ('stol', 'la silla'),
  ('säng', 'la cama'),
  ('soffa', 'el sofá'),
  ('lampa', 'la lámpara'),
  ('kylskåp', 'el refrigerador'),
  ('ugn', 'el horno'),
  ('dusch', 'la ducha'),
  ('spegel', 'el espejo'),
  ('handduk', 'la toalla'),
  ('kudde', 'la almohada'),
  ('filt', 'la manta'),
  ('nyckel', 'la llave'),
  ('trädgård', 'el jardín'),
  ('trappa', 'la escalera'),
  ('hylla', 'el estante'),
  ('tvättmaskin', 'la lavadora'),
  ('tallrik', 'el plato'),
  ('glas', 'el vaso'),
  ('kopp', 'la taza'),
  ('gaffel', 'el tenedor'),
  ('kniv', 'el cuchillo'),
  ('sked', 'la cuchara')
) as v(sv, es)
on conflict (pack_id, sv, es) do nothing;
