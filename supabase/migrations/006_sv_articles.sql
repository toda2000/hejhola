-- Article drill support. Spanish articles already live in the es text
-- ("la casa"); Swedish needs en/ett annotated per noun. Null = word is
-- not a drillable noun (verbs, phrases, adjectives).

alter table public.words
  add column sv_article text check (sv_article in ('en', 'ett'));

-- Annotate seed nouns. Matching on sv text alone is safe: the same
-- Swedish word has the same gender wherever it appears.
update public.words w
set sv_article = v.article
from (values
  -- food & drink
  ('mat', 'en'), ('vatten', 'ett'), ('kaffe', 'ett'), ('te', 'ett'),
  ('mjölk', 'en'), ('öl', 'en'), ('vin', 'ett'), ('juice', 'en'),
  ('bröd', 'ett'), ('ost', 'en'), ('ägg', 'ett'), ('smör', 'ett'),
  ('socker', 'ett'), ('salt', 'ett'), ('peppar', 'en'), ('kött', 'ett'),
  ('kyckling', 'en'), ('fisk', 'en'), ('ris', 'ett'), ('potatis', 'en'),
  ('grönsak', 'en'), ('frukt', 'en'), ('äpple', 'ett'), ('apelsin', 'en'),
  ('banan', 'en'), ('jordgubbe', 'en'), ('tomat', 'en'), ('lök', 'en'),
  ('vitlök', 'en'), ('soppa', 'en'), ('sallad', 'en'), ('glass', 'en'),
  ('kaka', 'en'), ('choklad', 'en'), ('frukost', 'en'), ('lunch', 'en'),
  ('middag', 'en'),
  -- home
  ('hus', 'ett'), ('lägenhet', 'en'), ('rum', 'ett'), ('kök', 'ett'),
  ('badrum', 'ett'), ('sovrum', 'ett'), ('vardagsrum', 'ett'), ('dörr', 'en'),
  ('fönster', 'ett'), ('golv', 'ett'), ('tak', 'ett'), ('vägg', 'en'),
  ('bord', 'ett'), ('stol', 'en'), ('säng', 'en'), ('soffa', 'en'),
  ('lampa', 'en'), ('kylskåp', 'ett'), ('ugn', 'en'), ('dusch', 'en'),
  ('spegel', 'en'), ('handduk', 'en'), ('kudde', 'en'), ('filt', 'en'),
  ('nyckel', 'en'), ('trädgård', 'en'), ('trappa', 'en'), ('hylla', 'en'),
  ('tvättmaskin', 'en'), ('tallrik', 'en'), ('glas', 'ett'), ('kopp', 'en'),
  ('gaffel', 'en'), ('kniv', 'en'), ('sked', 'en'),
  -- family & people
  ('familj', 'en'), ('mamma', 'en'), ('pappa', 'en'), ('bror', 'en'),
  ('syster', 'en'), ('son', 'en'), ('dotter', 'en'), ('barn', 'ett'),
  ('bebis', 'en'), ('mormor', 'en'), ('morfar', 'en'), ('make', 'en'),
  ('fru', 'en'), ('pojkvän', 'en'), ('flickvän', 'en'), ('vän', 'en'),
  ('granne', 'en'), ('kvinna', 'en'), ('man', 'en'), ('flicka', 'en'),
  ('pojke', 'en'), ('person', 'en'), ('folk', 'ett'), ('kusin', 'en'),
  ('moster', 'en'), ('morbror', 'en'),
  -- time & dates
  ('dag', 'en'), ('natt', 'en'), ('morgon', 'en'), ('eftermiddag', 'en'),
  ('vecka', 'en'), ('månad', 'en'), ('år', 'ett'), ('timme', 'en'),
  ('minut', 'en'), ('helg', 'en'), ('vår', 'en'), ('sommar', 'en'),
  ('höst', 'en'), ('vinter', 'en'),
  -- travel & city
  ('resa', 'en'), ('flygplats', 'en'), ('flygplan', 'ett'), ('tåg', 'ett'),
  ('buss', 'en'), ('bil', 'en'), ('tunnelbana', 'en'), ('biljett', 'en'),
  ('pass', 'ett'), ('resväska', 'en'), ('ryggsäck', 'en'), ('hotell', 'ett'),
  ('karta', 'en'), ('stad', 'en'), ('land', 'ett'), ('strand', 'en'),
  ('berg', 'ett'), ('skog', 'en'), ('sjö', 'en'), ('hav', 'ett'),
  ('väg', 'en'), ('gata', 'en'), ('bro', 'en'), ('kyrka', 'en'),
  ('museum', 'ett'), ('restaurang', 'en'), ('affär', 'en'), ('apotek', 'ett'),
  ('sjukhus', 'ett'), ('polis', 'en'),
  -- work & school
  ('arbete', 'ett'), ('kontor', 'ett'), ('chef', 'en'), ('kollega', 'en'),
  ('möte', 'ett'), ('lön', 'en'), ('dator', 'en'), ('telefon', 'en'),
  ('mejl', 'ett'), ('projekt', 'ett'), ('kund', 'en'), ('företag', 'ett'),
  ('anställd', 'en'), ('intervju', 'en'), ('semester', 'en'), ('uppgift', 'en'),
  ('lärare', 'en'), ('läkare', 'en'), ('sjuksköterska', 'en'), ('ingenjör', 'en'),
  ('utvecklare', 'en'), ('säljare', 'en'), ('skola', 'en'), ('universitet', 'ett'),
  ('kurs', 'en'), ('prov', 'ett'), ('betyg', 'ett'),
  -- opinions & feelings
  ('åsikt', 'en'), ('känsla', 'en'), ('tanke', 'en'), ('hopp', 'ett'),
  ('tvivel', 'ett'), ('förtroende', 'ett'), ('rädsla', 'en'), ('glädje', 'en'),
  ('sorg', 'en'), ('kärlek', 'en'), ('hat', 'ett'),
  -- weather & nature
  ('väder', 'ett'), ('sol', 'en'), ('regn', 'ett'), ('snö', 'en'),
  ('vind', 'en'), ('moln', 'ett'), ('storm', 'en'), ('blixt', 'en'),
  ('åska', 'en'), ('dimma', 'en'), ('is', 'en'), ('värme', 'en'),
  ('kyla', 'en'), ('träd', 'ett'), ('blomma', 'en'), ('gräs', 'ett'),
  ('löv', 'ett'), ('sten', 'en'), ('jord', 'en'), ('himmel', 'en'),
  ('stjärna', 'en'), ('måne', 'en'), ('ö', 'en'), ('flod', 'en'),
  ('djur', 'ett'), ('hund', 'en'), ('katt', 'en'), ('fågel', 'en'),
  ('häst', 'en'), ('ko', 'en'), ('gris', 'en'), ('får', 'ett')
) as v(sv, article)
where w.sv = v.sv;
