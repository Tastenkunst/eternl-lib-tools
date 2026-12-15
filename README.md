# @eternl/tools

TypeScript helpers for Bech32, BLAKE2b, hexadecimal data, logging, JSON and serialization.
The package exports ESM, CommonJS and TypeScript declarations.

## Installation

```sh
npm install @eternl/tools @noble/hashes@2.4.0 @scure/base@2.4.0
```

The two versioned libraries are runtime peers. Binary helpers use the Node.js
`Buffer` API. Supply a compatible implementation in environments without it.

```ts
import { Buffer } from 'node:buffer'
import { encodeBech32 } from '@eternl/tools/lib/bech32'
import { blake2b224 } from '@eternl/tools/lib/blake'

const digest = blake2b224(Buffer.from('example'))
console.log(encodeBech32('pool', digest))
```

## Imports

- `@eternl/tools` exports the utilities, `fileHashSubstringLength` and the
  serialization helpers `toDbJson`, `fromDbJson`, `fromDbJsonArray` and `toUIJson`.
- `@eternl/tools/log` provides `el`, `er`, `sl`, `warn`, `error` and `json`.
- `@eternl/tools/lib/<name>` supports `array`, `bech32`, `blake`, `crc8`, `hex`,
  `id`, `json`, `math`, `number`, `sleep`, `string` and `time`.

The JSON module converts between plain JSON and CBOR metadata JSON. It does
not encode binary CBOR. Pass large integers as `bigint` when constructing metadata.
Numeric inputs outside the safe integer range throw an error.
The reverse conversion returns decimal strings for integers outside
JavaScript's safe range. Database serialization uses tagged values for buffers and
`@eternl/big` integers. It rounds Big values with `toFixed(0)`. Use the same
Big constructor as the package when serializing values.
By default, `toUIJson` strips buffers. Pass `false` as its second argument to
preserve buffers throughout nested objects and arrays.

`json` clones JSON-compatible data. The returned type reflects `toJSON` results
such as dates and Big values serialized to strings. Functions and undefined
values disappear from objects and become null in arrays. `deepMerge` mutates
its target and returns a record with unknown values. Check the shape of the
merged fields before using them.

## Development

Use Node.js 24 and the pnpm version pinned in `package.json`.

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm typecheck
pnpm test
pnpm llms:check
pnpm test:package
```

The packed check uses installed dependencies in a temporary consumer. It
loads all 14 entry points, checks declarations and exercises serialization
in both module formats. Run `pnpm test:packed` to rebuild first.

The encoding fixtures use sequential bytes, short strings and intentionally
invalid inputs. The `xprv` prefix tests Bech32 length and validation rules.
The fixtures contain no wallet keys.

## License

This source and subsequent releases use [Apache-2.0](LICENSE).
See [NOTICE](NOTICE) for upstream attributions. Previously published
versions retain their original terms.
