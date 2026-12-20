import { mkdir } from 'node:fs/promises';
const { Image } = Bun as typeof Bun & {
  Image: new (file: Bun.BunFile) => { webp(options: { quality: number }): { dataurl(): Promise<string> } };
};
await mkdir('dist', { recursive: true });
for (const entry of ['backend', 'frontend']) {
  const result = await Bun.build({
    entrypoints: [`src/${entry}.ts`], outdir: 'dist', naming: `${entry}.js`,
    target: entry === 'backend' ? 'bun' : 'browser', format: 'esm', minify: false, sourcemap: 'none',
    plugins: [{
      name: 'inline-assets',
      setup(build) {
        build.onLoad({ filter: /\.(png|ttf)$/ }, async args => {
          const file = Bun.file(args.path);
          const url = args.path.endsWith('.ttf')
            ? `data:font/ttf;base64,${Buffer.from(await file.arrayBuffer()).toString('base64')}`
            : await new Image(file).webp({ quality: 95 }).dataurl();
          return { contents: `export default ${JSON.stringify(url)}`, loader: 'js' };
        });
      },
    }],
  });
  if (!result.success) { for (const log of result.logs) console.error(log); process.exit(1); }
  console.log(`Built ${entry}: ${result.outputs[0].size.toLocaleString()} bytes`);
}
