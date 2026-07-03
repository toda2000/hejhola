-- HejHola seed: example sentences for a first batch of words.
-- Powers the fill-in-the-blank game. The sentence always contains the word
-- exactly as stored (articles included), so the game can blank it out.
-- Idempotent: plain updates, safe to re-run.

update public.words w
set sv_example = v.svx, es_example = v.esx
from (values
  ('mat',      'Jag lagar mat varje kväll.',            'La comida está lista.'),
  ('vatten',   'Kan jag få vatten, tack?',              '¿Me traes el agua, por favor?'),
  ('kaffe',    'Jag dricker kaffe på morgonen.',        'Tomo el café por la mañana.'),
  ('te',       'Vill du ha te eller kaffe?',            'Prefiero el té sin azúcar.'),
  ('mjölk',    'Jag köper mjölk och bröd.',             'La leche está en el refrigerador.'),
  ('öl',       'Han dricker öl på fredagar.',           'La cerveza está fría.'),
  ('vin',      'Vi delar en flaska vin.',               'El vino tinto es mi favorito.'),
  ('bröd',     'Jag äter bröd till frukost.',           'El pan está recién hecho.'),
  ('ost',      'Det finns ost i kylskåpet.',            'El queso es de Francia.'),
  ('ägg',      'Jag kokar ett ägg.',                    'El huevo está cocido.'),
  ('socker',   'Jag tar kaffe utan socker.',            'El azúcar está en la mesa.'),
  ('kött',     'Hon äter inte kött.',                   'La carne está en el horno.'),
  ('kyckling', 'Vi grillar kyckling ikväll.',           'El pollo está delicioso.'),
  ('fisk',     'Vi äter fisk på fredagar.',             'El pescado es fresco.'),
  ('ris',      'Jag kokar ris till middagen.',          'El arroz está listo.'),
  ('äpple',    'Jag äter ett äpple varje dag.',         'La manzana es roja.'),
  ('frukost',  'Vi äter frukost klockan sju.',          'El desayuno es a las siete.'),
  ('lunch',    'Vi ses på lunch imorgon.',              'El almuerzo es al mediodía.'),
  ('middag',   'Vi lagar middag tillsammans.',          'La cena está casi lista.'),
  ('soppa',    'Jag vill ha soppa till lunch.',         'La sopa está caliente.')
) as v(sv, svx, esx)
where w.sv = v.sv
  and w.pack_id in (select id from public.packs where slug = 'food-drink');

update public.words w
set sv_example = v.svx, es_example = v.esx
from (values
  ('hus',     'Vi bor i ett gult hus.',            'La casa tiene un jardín.'),
  ('kök',     'Vi lagar mat i vårt kök.',          'La cocina es muy grande.'),
  ('badrum',  'Huset har två badrum.',             'El baño está a la derecha.'),
  ('dörr',    'Vi behöver en ny dörr.',            'La puerta está abierta.'),
  ('fönster', 'Öppna ett fönster, tack.',          'La ventana está cerrada.'),
  ('bord',    'Boken ligger på ett bord.',         'La mesa es de madera.'),
  ('stol',    'Han sitter på en stol.',            'La silla es cómoda.'),
  ('säng',    'Jag ligger i min säng.',            'La cama es muy grande.'),
  ('soffa',   'Vi sitter i vår soffa.',            'El sofá es nuevo.'),
  ('lampa',   'Jag tänder en lampa.',              'La lámpara está en la mesa.'),
  ('nyckel',  'Jag hittar inte min nyckel.',       'La llave está en mi bolsa.'),
  ('kopp',    'Vill du ha en kopp kaffe?',         'La taza está llena de café.'),
  ('glas',    'Kan jag få ett glas vatten?',       'El vaso está vacío.'),
  ('kniv',    'Jag skär bröd med en kniv.',        'El cuchillo está afilado.'),
  ('sked',    'Jag rör om med en sked.',           'La cuchara es de plata.')
) as v(sv, svx, esx)
where w.sv = v.sv
  and w.pack_id in (select id from public.packs where slug = 'home');
