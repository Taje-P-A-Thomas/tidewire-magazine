import { test } from 'node:test'
import assert from 'node:assert/strict'
import { likePattern, searchWords } from '../src/lib/search.ts'
import { revalidateSite, slugField, slugify } from '../src/lib/fields.ts'

test('search splits into lower-case words, at most eight', () => {
  assert.deepEqual(searchWords('  Mesh   NETWORK '), ['mesh', 'network'])
  assert.deepEqual(searchWords(''), [])
  assert.deepEqual(searchWords('   '), [])
  assert.equal(searchWords('a b c d e f g h i j').length, 8)
})

test('search patterns match anywhere and escape LIKE wildcards', () => {
  assert.equal(likePattern('reggae'), '%reggae%')
  assert.equal(likePattern('100%'), '%100\\%%')
  assert.equal(likePattern('snake_case'), '%snake\\_case%')
  assert.equal(likePattern('back\\slash'), '%back\\\\slash%')
})

test('slugify makes plain URL slugs', () => {
  assert.equal(
    slugify('The island that runs on a mesh network'),
    'the-island-that-runs-on-a-mesh-network',
  )
  assert.equal(slugify('  Café — Fort-de-France! '), 'cafe-fort-de-france')
  assert.equal(slugify('Über 100% Riddims'), 'uber-100-riddims')
  assert.equal(slugify('x'.repeat(120)).length, 80)
  assert.equal(slugify('---'), '')
})

test('the slug field fills in from the title when left empty', () => {
  const field = slugField('title')
  assert.equal(field.name, 'slug')
  assert.equal(field.unique, true)
  const hook = field.hooks.beforeValidate[0]
  assert.equal(hook({ value: '', data: { title: 'Hello World' } }), 'hello-world')
  assert.equal(hook({ value: 'My Own Slug', data: { title: 'Ignored' } }), 'my-own-slug')
  assert.equal(hook({ value: undefined, data: {} }), undefined)
})

test('revalidateSite skips seed runs and demo edits and never throws outside Next', async () => {
  await revalidateSite({ req: { context: { skipRevalidate: true } } })
  await revalidateSite({ req: { user: { role: 'demo' } } })
  await revalidateSite({ req: { user: { role: 'editor' } } })
})
