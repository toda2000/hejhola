-- Chileanization pass: the household's Spanish is Chilean, so the word
-- bank should teach the words her family actually uses. Spain-set boss
-- scenarios deliberately keep peninsular vocabulary. Idempotent.
-- NEEDS NATIVE REVIEW by the household's Chilean.

update public.words set es = 'el auto' where sv = 'bil' and es = 'el carro';
update public.words set es_example = 'El auto es rojo.' where sv = 'bil' and es_example = 'El carro es rojo.';

update public.words set es = 'el bus' where sv = 'buss' and es = 'el autobús';
update public.words set es_example = 'El bus pasa cada diez minutos.' where sv = 'buss' and es_example = 'El autobús pasa cada diez minutos.';

update public.words set es = 'la frutilla' where sv = 'jordgubbe' and es = 'la fresa';

update public.words set es = 'el departamento' where sv = 'lägenhet' and es = 'el apartamento';

update public.words set es = 'el computador' where sv = 'dator' and es = 'la computadora';

update public.words set es = 'el pasaje' where sv = 'biljett' and es = 'el boleto';
update public.words set es_example = 'El pasaje cuesta veinte euros.' where sv = 'biljett' and es_example = 'El boleto cuesta veinte euros.';

update public.words set es = 'la torta' where sv = 'kaka' and es = 'el pastel';

-- La palta earns her place in the food pack.
with p as (select id from public.packs where slug = 'food-drink')
insert into public.words (pack_id, sv, es, sv_example, es_example)
select p.id, 'avokado', 'la palta', 'Vill du ha avokado på mackan?', 'La palta está madura.'
from p
on conflict (pack_id, sv, es) do nothing;
