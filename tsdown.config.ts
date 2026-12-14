import { defineConfig }       from 'tsdown'

export default defineConfig({

  clean:                      true,
  dts:                        true,
  format:                     [ 'esm', 'cjs' ],
  sourcemap:                  true,
  target:                     'es2022',
  entry:                      [
    'src/index.ts',
    'src/log/index.ts',
    'src/lib/array.ts',
    'src/lib/bech32.ts',
    'src/lib/blake.ts',
    'src/lib/crc8.ts',
    'src/lib/hex.ts',
    'src/lib/id.ts',
    'src/lib/json.ts',
    'src/lib/math.ts',
    'src/lib/number.ts',
    'src/lib/sleep.ts',
    'src/lib/string.ts',
    'src/lib/time.ts'
  ],
  outDir:                     'dist'
})
