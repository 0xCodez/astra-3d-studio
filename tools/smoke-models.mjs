import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Color } from 'three';
import { changed, frame } from './smoke-frames.mjs';

// The gallery reuses 11 geometries across 124 visible mesh instances.
// Compare the inspector with the GLB the browser actually received.
async function exported(response, name, meshes, triangles) {
  const vessel = ['skiff', 'atlas'].includes(name);
  const file = new URL((vessel ? '../studio/atlas/models/' : '../examples/inspection/') + name + '.glb', import.meta.url);
  const bytes = await response.body();
  assert(bytes.equals(await readFile(file)), name + '.glb differs from the checked-in export');
  assert.equal(bytes.toString('ascii', 0, 4), 'glTF');
  assert.equal(bytes.readUInt32LE(4), 2);
  assert.equal(bytes.readUInt32LE(8), bytes.length);
  assert.equal(bytes.toString('ascii', 16, 20), 'JSON');
  const glb = JSON.parse(bytes.toString('utf8', 20, 20 + bytes.readUInt32LE(12)));
  const parts = glb.nodes.flatMap(node => glb.meshes[node.mesh]?.primitives ?? []);
  assert.equal(parts.length, meshes, name + ' instance count');
  assert.equal(parts.reduce((count, part) => count + glb.accessors[part.indices].count / 3, 0), triangles);
  const materials = glb.materials.map(material => {
    const pbr = material.pbrMetallicRoughness;
    return {
      label: material.name.replace(/ \/ PBR$/, ''),
      metal: Number((pbr.metallicFactor ?? 1).toFixed(3)),
      rough: Number((pbr.roughnessFactor ?? 1).toFixed(3)),
      base: '#' + new Color().fromArray(pbr.baseColorFactor ?? [1, 1, 1, 1]).getHexString(),
    };
  });
  return { meshes, materials, vessel };
}

async function checkMenu(page, model, target, selection) {
  const probe = page.locator('summary');
  assert.equal(await page.locator('#values').textContent(),
    model.meshes + (model.vessel ? ' parts · ' : ' meshes · ') + model.materials.length + ' materials');
  await probe.click();
  const rows = page.locator('#list button');
  const shown = await rows.evaluateAll(buttons => buttons.map(button => {
    const [label, metal, rough] = [...button.children].map(cell => cell.textContent);
    return { label, metal: Number(metal), rough: Number(rough), base: button.style.getPropertyValue('--base') };
  }));
  const order = (a, b) => a.label.localeCompare(b.label);
  assert.deepEqual(shown.toSorted(order), model.materials.toSorted(order), 'Exported PBR factors and swatches');
  const row = rows.nth(shown.findIndex(m => m.label === target));
  await row.click();
  assert.equal(await row.getAttribute('aria-pressed'), 'true');
  assert.equal(await page.locator('#material').textContent(), target);
  assert.equal(await page.locator('#values').textContent(), selection);
  assert.equal(await page.locator('#probe').getAttribute('open'), null);
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('#material').textContent(), 'Pick a material');
}

export async function inspect(page, lens, responses) {
  assert.equal(responses.length, 1, 'Only the lens should download initially');
  const model = await exported(responses[0], 'meridian', 73, 219444);
  assert.equal(model.materials.length, 16);
  await checkMenu(page, model, 'Crown glass', 'Metal 0.00 · Rough 0.054 · IOR 1.52');

  // Exercise the raycaster, not just the material menu. The lens occupies
  // the middle of the frame. Its polished rim is a distinct selectable part.
  const { width, height } = page.viewportSize();
  await page.mouse.click(width / 2, height * .45);
  assert.equal(await page.locator('#material').textContent(), 'Brass - polished');
  await page.keyboard.press('Escape');

  await page.locator('[data-model=hall]').click();
  const hall = changed(lens, await frame(page, 'brass gallery'));
  assert.equal(responses.length, 2, 'Expected the Unreal gallery to download on demand');
  assert.equal(new URL(page.url()).searchParams.get('model'), 'hall');
  const gallery = await exported(responses[1], 'gallery', 124, 16608);
  assert.equal(gallery.materials.length, 6);
  await checkMenu(page, gallery, 'Enamel', 'Metal 0.22 · Rough 0.25');

  await page.locator('[data-pass=wire]').click();
  changed(hall, await frame(page, 'gallery wire'));
  await checkMenu(page, gallery, 'Brass', 'Metal 0.92 · Rough 0.26');
  await page.locator('[data-model=lens]').click();
  const wire = changed(lens, await frame(page, 'lens wire'));
  assert.equal(responses.length, 2, 'Switching back should reuse the lens');
  assert.equal(await page.locator('#values').textContent(), '73 meshes · 16 materials');
  assert.equal(new URL(page.url()).searchParams.get('pass'), 'wire');
  await page.locator('[data-pass=clay]').click();
  const clay = changed(lens, await frame(page, 'lens clay'));
  changed(wire, clay);

  for (const [id, parts, tris, material, factors] of [
    ['atlas', 91, 268260, 'ceramic orange | study', 'Metal 0.12 · Rough 0.46'],
    ['skiff', 4, 99806, 'Boat nails', 'Metal 0.50 · Rough 0.46'],
  ]) {
    const before = responses.length;
    await page.locator('[data-model=' + id + ']').click();
    const matte = changed(clay, await frame(page, id + ' clay'));
    assert.equal(responses.length, before + 1, id + ' should be loaded once, on selection');
    const hull = await exported(responses.at(-1), id, parts, tris);
    await page.locator('[data-pass=final]').click();
    const colour = changed(matte, await frame(page, id + ' final'));
    await checkMenu(page, hull, material, factors);
    await page.locator('[data-pass=wire]').click();
    changed(colour, await frame(page, id + ' wire'));
    await page.locator('[data-pass=clay]').click();
  }
  await page.locator('[data-model=atlas]').click();
  await frame(page, 'cached atlas');
  assert.equal(responses.length, 4, 'The studio should reuse all four exports');
}
