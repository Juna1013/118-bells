// 梵鐘・鐘楼・撞木を GLB に書き出す（単位 m、Y-up）。鐘だけの版と、鐘楼込みの版の2つ。
// 使い方: npm i playwright-core three@0.170.0 を済ませた場所で  node export-glb.mjs <このプロジェクトのURL> <出力先>
import { chromium } from 'playwright-core';
import { writeFileSync } from 'node:fs';
const [, , url, out] = process.argv, b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal'] }), p = await b.newPage();
await p.goto(new URL('#bronze', url).href);   // 初期表示は元素の鐘なので、青銅で開く
await p.waitForFunction(() => window.joya, null, { timeout: 40000 });
for (const [name, parts] of [['bonsho', ['bell']], ['joya-no-kane', ['bell', 'shoro']]]) {
  const s = await p.evaluate(async parts => {
    const { GLTFExporter } = await import('three/addons/exporters/GLTFExporter.js'), { T, bell } = joya, root = new T.Group(); root.name = '除夜の鐘';
    for (const k of parts) { const c = joya[k].clone(true); if (k === 'bell') c.position.set(0, parts.length > 1 ? .72 : 0, 0); root.add(c); }
    root.traverse(o => { o.userData = {}; if (!o.isMesh) return; const g = o.geometry = o.geometry.clone(), c = g.attributes.color; g.userData = {}; if (c && !o.material.vertexColors) g.deleteAttribute('color'); else if (c) { const a = new Uint8Array(c.count * 4); for (let i = 0; i < c.count; i++) { for (let k = 0; k < 3; k++) a[i * 4 + k] = Math.min(255, Math.max(0, c.getComponent(i, k) * 212)); a[i * 4 + 3] = 255; } g.setAttribute('color', new T.BufferAttribute(a, 4, true)); } });
    const buf = new Uint8Array(await new GLTFExporter().parseAsync(root, { binary: true, maxTextureSize: 4096 })); let t = ''; for (let i = 0; i < buf.length; i += 32768) t += String.fromCharCode.apply(null, buf.subarray(i, i + 32768)); return btoa(t);
  }, parts);
  const d = Buffer.from(s, 'base64'); writeFileSync(`${out}/${name}.glb`, d); console.log(name + '.glb', (d.length / 1048576).toFixed(1) + 'MB');
}
await b.close();
