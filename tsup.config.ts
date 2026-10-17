import { defineConfig } from 'tsup';
export default defineConfig({
  entry: { index: 'src/index.ts', react: 'src/react.tsx', vue: 'src/vue.ts' },
  format: ['esm'],
  dts: true,
  sourcemap: true,
  clean: true,
  treeshake: true,
  splitting: true,
  external: ['react', 'react-dom', 'vue']
});
