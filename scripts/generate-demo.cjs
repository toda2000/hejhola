const fs = require('node:fs'),
  path = require('node:path')
const root = path.resolve(__dirname, '..')
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8')
const write = (file, value) => fs.writeFileSync(path.join(root, file), value)
// Static, fictional demo data comes from the public seed corpus, never production accounts.
const packs = [],
  words = [],
  examples = new Map(),
  articles = new Map()
for (const file of ['seed.sql', 'seed_level2.sql', 'seed_level3.sql']) {
  const sql = read('supabase/' + file)
  const intro = sql.split('with p as')[0]
  for (const m of intro.matchAll(
    /\('([^']+)',\s*'([^']+)',\s*'([^']+)',\s*([123])\)/g,
  ))
    packs.push({ slug: m[1], name: m[2], category: m[3], level: Number(m[4]) })
  for (const block of sql.split('with p as').slice(1)) {
    const slug = block.match(/slug = '([^']+)'/)?.[1]
    for (const m of block.matchAll(/\('((?:[^']|'')*)',\s*'((?:[^']|'')*)'\)/g))
      words.push({
        slug,
        sv: m[1].replaceAll("''", "'"),
        es: m[2].replaceAll("''", "'"),
      })
  }
}
for (const file of ['seed_examples.sql', 'seed_examples2.sql'])
  for (const block of read('supabase/' + file)
    .split('update public.words w')
    .slice(1)) {
    const slug = block.match(/slug = '([^']+)'/)?.[1]
    for (const m of block.matchAll(
      /\('((?:[^']|'')*)',\s*'((?:[^']|'')*)',\s*'((?:[^']|'')*)'\)/g,
    ))
      examples.set(slug + '|' + m[1], { sv_example: m[2], es_example: m[3] })
  }
for (const m of read('supabase/migrations/006_sv_articles.sql').matchAll(
  /\('([^']+)', '(en|ett)'\)/g,
))
  articles.set(m[1], m[2])
for (const word of words) {
  Object.assign(
    word,
    {
      sv_example: null,
      es_example: null,
      sv_article: articles.get(word.sv) || null,
    },
    examples.get(word.slug + '|' + word.sv) || {},
  )
}
const replacements = {
  'el carro': 'el auto',
  'el autobús': 'el bus',
  'la fresa': 'la frutilla',
  'el apartamento': 'el departamento',
  'la computadora': 'el computador',
  'el boleto': 'el pasaje',
  'el pastel': 'la torta',
}
for (const w of words)
  if (replacements[w.es]) {
    if (w.es_example)
      w.es_example = w.es_example.replace(
        new RegExp(w.es, 'i'),
        replacements[w.es],
      )
    w.es = replacements[w.es]
  }
words.push({
  slug: 'food-drink',
  sv: 'avokado',
  es: 'la palta',
  sv_example: 'Vill du ha avokado på mackan?',
  es_example: 'La palta está madura.',
  sv_article: articles.get('avokado') || 'en',
})
write('src/lib/demo-data.json', JSON.stringify({ packs, words }))

console.log(
  'Demo corpus generated from public seeds:',
  packs.length,
  'packs,',
  words.length,
  'words',
)
