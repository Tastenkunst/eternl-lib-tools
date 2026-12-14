import assert                 from 'node:assert/strict'
import { createRequire }      from 'node:module'

const require                 = createRequire(import.meta.url)
const [format, ...entries]    = process.argv.slice(2)
const load                    = name => format === 'esm' ? import(name) : require(name)
const api                     = await load('@eternl/tools')
const { Big }                 = await load('@eternl/big')

for (const name of entries) {

  const entry                 = await load(name)

  assert.ok(Object.keys(entry).length > 0, name)
}

const blake                   = await load('@eternl/tools/lib/blake')
const json                    = await load('@eternl/tools/lib/json')

assert.equal(blake.blake2b224Str(Buffer.alloc(0)), '836cc68931c2e4e3e838602eca1902591d216837bafddfe6f0c8cb07')
assert.equal(json.createJsonFromCborMetadataJson, api.createJsonFromCborMetadataJson)

const source              = { coin: Big('9007199254740993000'), nested: [ { fee: Big('-42') } ], bytes: Buffer.from('aabb', 'hex') }
const stored              = api.toDbJson(source)

assert.deepEqual(stored, {
  coin:                   { __eternlSerde: 'big.v1', v: '9007199254740993000' },
  nested:                 [ { fee: { __eternlSerde: 'big.v1', v: '-42' } } ],
  bytes:                  { __eternlSerde: 'buffer.v1', v: 'qrs=' },
})

const revived             = api.fromDbJson(stored)

assert.ok(revived.coin instanceof Big)
assert.equal(revived.coin.toFixed(0), '9007199254740993000')
assert.equal(revived.nested[0].fee.toFixed(0), '-42')
assert.deepEqual(revived.bytes, source.bytes)
assert.deepEqual(api.toUIJson(source), { coin: '9007199254740993000', nested: [ { fee: '-42' } ] })
assert.ok(source.coin instanceof Big)
console.log(`${format}: packed serialization and exact-value round trip passed`)
