-- HejHola seed: Tier 3 curated packs (roughly B1). Idempotent.

insert into public.packs (slug, name, category, level) values
  ('opinions-feelings', 'Opinions & feelings', 'opinions',   3),
  ('abstract-verbs',    'Abstract verbs',      'verbs',      3),
  ('connectors',        'Connectors & nuance', 'connectors', 3),
  ('weather-nature',    'Weather & nature',    'nature',     3)
on conflict (slug) do nothing;

with p as (select id from public.packs where slug = 'opinions-feelings')
insert into public.words (pack_id, sv, es)
select p.id, v.sv, v.es from p, (values
  ('åsikt', 'la opinión'),
  ('känsla', 'el sentimiento'),
  ('tanke', 'el pensamiento'),
  ('jag håller med', 'estoy de acuerdo'),
  ('jag håller inte med', 'no estoy de acuerdo'),
  ('jag tror det', 'creo que sí'),
  ('enligt mig', 'en mi opinión'),
  ('du har rätt', 'tienes razón'),
  ('du har fel', 'estás equivocado'),
  ('intressant', 'interesante'),
  ('konstigt', 'extraño'),
  ('säker', 'seguro'),
  ('osäker', 'inseguro'),
  ('orolig', 'preocupado'),
  ('stolt', 'orgulloso'),
  ('avundsjuk', 'celoso'),
  ('besviken', 'decepcionado'),
  ('förvånad', 'sorprendido'),
  ('nervös', 'nervioso'),
  ('lugn', 'tranquilo'),
  ('stressad', 'estresado'),
  ('hopp', 'la esperanza'),
  ('tvivel', 'la duda'),
  ('förtroende', 'la confianza'),
  ('rädsla', 'el miedo'),
  ('glädje', 'la alegría'),
  ('sorg', 'la tristeza'),
  ('kärlek', 'el amor'),
  ('hat', 'el odio')
) as v(sv, es)
on conflict (pack_id, sv, es) do nothing;

with p as (select id from public.packs where slug = 'abstract-verbs')
insert into public.words (pack_id, sv, es)
select p.id, v.sv, v.es from p, (values
  ('tänka', 'pensar'),
  ('tro', 'creer'),
  ('mena', 'querer decir'),
  ('minnas', 'recordar'),
  ('glömma', 'olvidar'),
  ('förstå', 'comprender'),
  ('förklara', 'explicar'),
  ('fråga', 'preguntar'),
  ('svara', 'responder'),
  ('betyda', 'significar'),
  ('välja', 'elegir'),
  ('bestämma', 'decidir'),
  ('försöka', 'intentar'),
  ('lyckas', 'lograr'),
  ('misslyckas', 'fracasar'),
  ('ändra', 'cambiar'),
  ('fortsätta', 'continuar'),
  ('drömma', 'soñar'),
  ('föreslå', 'proponer'),
  ('lova', 'prometer'),
  ('ljuga', 'mentir'),
  ('erkänna', 'admitir'),
  ('undvika', 'evitar'),
  ('upptäcka', 'descubrir'),
  ('skapa', 'crear'),
  ('utveckla', 'desarrollar'),
  ('förbättra', 'mejorar'),
  ('jämföra', 'comparar'),
  ('bevisa', 'demostrar'),
  ('tvivla', 'dudar'),
  ('ångra', 'arrepentirse'),
  ('sakna', 'extrañar'),
  ('ta hand om', 'cuidar')
) as v(sv, es)
on conflict (pack_id, sv, es) do nothing;

with p as (select id from public.packs where slug = 'connectors')
insert into public.words (pack_id, sv, es)
select p.id, v.sv, v.es from p, (values
  ('och', 'y'),
  ('men', 'pero'),
  ('eller', 'o'),
  ('för att', 'para'),
  ('eftersom', 'porque'),
  ('därför', 'por eso'),
  ('trots att', 'a pesar de que'),
  ('även om', 'aunque'),
  ('medan', 'mientras'),
  ('innan', 'antes de'),
  ('efter', 'después de'),
  ('tills', 'hasta'),
  ('om', 'si'),
  ('när', 'cuando'),
  ('dock', 'sin embargo'),
  ('dessutom', 'además'),
  ('till exempel', 'por ejemplo'),
  ('egentligen', 'en realidad'),
  ('faktiskt', 'de hecho'),
  ('äntligen', 'por fin'),
  ('plötsligt', 'de repente'),
  ('förresten', 'por cierto'),
  ('ungefär', 'más o menos'),
  ('nästan', 'casi'),
  ('ganska', 'bastante'),
  ('verkligen', 'realmente'),
  ('tyvärr', 'desafortunadamente'),
  ('precis', 'exacto'),
  ('alltså', 'o sea'),
  ('i alla fall', 'de todos modos'),
  ('istället', 'en cambio')
) as v(sv, es)
on conflict (pack_id, sv, es) do nothing;

with p as (select id from public.packs where slug = 'weather-nature')
insert into public.words (pack_id, sv, es)
select p.id, v.sv, v.es from p, (values
  ('väder', 'el clima'),
  ('sol', 'el sol'),
  ('regn', 'la lluvia'),
  ('snö', 'la nieve'),
  ('vind', 'el viento'),
  ('moln', 'la nube'),
  ('storm', 'la tormenta'),
  ('blixt', 'el rayo'),
  ('åska', 'el trueno'),
  ('dimma', 'la niebla'),
  ('is', 'el hielo'),
  ('värme', 'el calor'),
  ('kyla', 'el frío'),
  ('träd', 'el árbol'),
  ('blomma', 'la flor'),
  ('gräs', 'la hierba'),
  ('löv', 'la hoja'),
  ('sten', 'la piedra'),
  ('jord', 'la tierra'),
  ('himmel', 'el cielo'),
  ('stjärna', 'la estrella'),
  ('måne', 'la luna'),
  ('ö', 'la isla'),
  ('flod', 'el río'),
  ('djur', 'el animal'),
  ('hund', 'el perro'),
  ('katt', 'el gato'),
  ('fågel', 'el pájaro'),
  ('häst', 'el caballo'),
  ('ko', 'la vaca'),
  ('gris', 'el cerdo'),
  ('får', 'la oveja'),
  ('fisk', 'el pez')
) as v(sv, es)
on conflict (pack_id, sv, es) do nothing;
