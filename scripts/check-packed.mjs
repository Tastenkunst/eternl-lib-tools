import assert                 from 'node:assert/strict'
import { execFileSync }       from 'node:child_process'
import { access, copyFile, mkdir, mkdtemp, readFile, readdir, realpath, rename, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir }             from 'node:os'
import { join }               from 'node:path'

const scratch                 = await mkdtemp(join(tmpdir(), 'eternl-tools-packed-'))
const modules                 = join(scratch, 'node_modules')
const packed                  = join(modules, '@eternl/tools')
const readManifest            = async root => JSON.parse(await readFile(join(root, 'package.json'), 'utf8'))
const libraries               = [
  'array', 'bech32', 'blake', 'crc8', 'hex', 'id', 'json', 'math', 'number', 'sleep', 'string', 'time'
]
const entries                 = [ '@eternl/tools', '@eternl/tools/log', ...libraries.map(name => '@eternl/tools/lib/' + name) ]

try {

  execFileSync('pnpm', [ 'pack', '--pack-destination', scratch ])

  const tarball               = (await readdir(scratch)).find(name => name.endsWith('.tgz'))

  assert.ok(tarball, 'Missing package tarball')
  execFileSync('tar', [ '-xzf', join(scratch, tarball), '-C', scratch ])
  await mkdir(join(modules, '@eternl'), { recursive: true })
  await rename(join(scratch, 'package'), packed)

  const manifest              = await readManifest(packed)
  const source                = await readManifest('.')

  const index                 = await readFile(join(packed, 'llms.txt'), 'utf8')

  for (const [, link] of index.matchAll(/\]\((\.\/[^)#]+)(?:#[^)]*)?\)/g)) {

    await access(join(packed, link))
  }

  assert.deepEqual(await readFile(join(packed, 'CHANGELOG.md')), await readFile('CHANGELOG.md'))
  assert.equal(manifest.name, '@eternl/tools')
  assert.equal(manifest.publishConfig.access, 'public')
  assert.equal(manifest.license, 'Apache-2.0')
  assert.deepEqual(manifest.dependencies, source.dependencies)
  assert.deepEqual(manifest.peerDependencies, source.peerDependencies)
  assert.deepEqual((await readdir(packed)).sort(), [ 'CHANGELOG.md', 'LICENSE', 'NOTICE', 'README.md', 'dist', 'llms.txt', 'package.json' ])

  for (const file of [ 'LICENSE', 'NOTICE', 'llms.txt' ]) {

    assert.deepEqual(await readFile(join(packed, file)), await readFile(file), file)
  }

  for (const file of await readdir(join(packed, 'dist'), { recursive: true })) {

    assert.doesNotMatch(file, /\.test[.\w]*$|\.json$/)
  }

  // Resolve only the declared dependencies and Node types from the installed checkout.
  const dependencies          = { ...manifest.dependencies, ...manifest.peerDependencies, '@types/node': source.devDependencies['@types/node'] }

  for (const [name, version] of Object.entries(dependencies)) {

    assert.match(version, /^\d+\.\d+\.\d+$/, name)
    await mkdir(join(modules, name, '..'), { recursive: true })
    await symlink(await realpath(join('node_modules', name)), join(modules, name), 'junction')
  }

  await copyFile(new URL('./consumer.mjs', import.meta.url), join(scratch, 'consumer.mjs'))

  for (const format of [ 'commonjs', 'esm' ]) {

    execFileSync(process.execPath, [ 'consumer.mjs', format, ...entries ], { cwd: scratch, stdio: 'inherit' })
  }

  const consumer              = [
    ...entries.map((name, index) => `import type * as Entry${index} from '${name}'`),
    "import { blake2b224 } from '@eternl/tools/lib/blake'",
    "import { encodeBech32 } from '@eternl/tools/lib/bech32'",
    "const encoded: string = encodeBech32('pool', blake2b224(Buffer.from('example')))"
  ]

  await writeFile(join(scratch, 'consumer.mts'), consumer.join('\n'))
  await copyFile(new URL('./consumer-types.mts', import.meta.url), join(scratch, 'consumer-types.mts'))
  execFileSync('tsc', [ '--ignoreConfig', '--noEmit', '--strict', '--module', 'NodeNext', '--target', 'ES2022', '--types', 'node', 'consumer.mts', 'consumer-types.mts' ],
    { cwd: scratch, stdio: 'inherit' })

  console.log(`Verified ${entries.length} packed entry points in ESM, CommonJS and TypeScript.`)
}

finally {

  await rm(scratch, { recursive: true, force: true })
}
