/* PULSO: convert imported photos locally; preserve JPEG originals and credits. */
'use strict';
const fs = require('node:fs/promises');
const path = require('node:path');
const root = __dirname;
const assets = path.join(root, 'assets');
const manifestPath = path.join(root, 'photo-manifest.js');
const sharp = require(process.argv[2] || 'sharp');
const keys = ['ruido', 'nudo', 'trama'];
const exists = async file => { try { await fs.access(file); return true; } catch { return false; } };
async function main() {
  const raw = (await fs.readFile(manifestPath, 'utf8')).replace(/^\uFEFF/, '');
  const match = raw.match(/window\.PULSO_PHOTOS\s*=\s*(\{[\s\S]*\})\s*;?\s*$/);
  if (!match) throw new Error('No se pudo leer photo-manifest.js; no se modificaron sus datos.');
  const manifest = JSON.parse(match[1]);
  let completed = 0, before = 0, after = 0;
  for (const key of keys) {
    const entry = manifest[key];
    if (!entry) { console.warn(`Falta ${key} en el manifiesto. Importa esa fotografia primero.`); continue; }
    const jpg = path.join(assets, `${key}-photo.jpg`);
    const webp = path.join(assets, `${key}-photo.webp`);
    const tmp = path.join(assets, `${key}-photo.tmp.webp`);
    try {
      if (entry.file === `${key}-photo.webp` && await exists(webp)) {
        const meta = await sharp(webp).metadata();
        if (meta.format !== 'webp') throw new Error('El archivo existente no es WebP valido.');
        entry.width = meta.width; entry.height = meta.height;
      } else {
        if (!(await exists(jpg))) throw new Error('No se encontro el JPG original.');
        const info = await sharp(jpg).rotate().resize({width:1600,height:1600,fit:'inside',withoutEnlargement:true}).webp({quality:80,effort:5}).toFile(tmp);
        await fs.rename(tmp, webp);
        entry.file = `${key}-photo.webp`;
        entry.width = info.width; entry.height = info.height;
      }
      const output = (await fs.stat(webp)).size;
      if (await exists(jpg)) {
        const input = (await fs.stat(jpg)).size; before += input; after += output;
        console.log(`${key}: ${(input/1024).toFixed(1)} KB -> ${(output/1024).toFixed(1)} KB (${((1-output/input)*100).toFixed(1)}% de reduccion)`);
      } else console.log(`${key}: ${(output/1024).toFixed(1)} KB WebP`);
      completed++;
    } catch (error) { console.warn(`${key}: ${error.message}. Se conserva la entrada anterior.`); }
    finally { await fs.rm(tmp,{force:true}); }
  }
  if (completed) {
    const temp = `${manifestPath}.tmp`;
    await fs.writeFile(temp, `window.PULSO_PHOTOS = ${JSON.stringify(manifest,null,2)};\n`, 'utf8');
    await fs.rename(temp, manifestPath);
  }
  console.log(`Fotografias WebP listas: ${completed}/3.`);
  if (before) console.log(`Total comparado: ${(before/1024).toFixed(1)} KB -> ${(after/1024).toFixed(1)} KB.`);
  if (completed < 3) process.exitCode = 1;
}
main().catch(err=>{console.error(err.message);process.exitCode=1;});
