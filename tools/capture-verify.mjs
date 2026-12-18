import { PASSES } from './capture-options.mjs';

export function validateRecord(frame, data, { width, height }) {
  if (!frame.ready || data.length < 33 || data.toString('hex', 0, 8) !== '89504e470d0a1a0a' ||
    data.readUInt32BE(16) !== width || data.readUInt32BE(20) !== height) {
    throw Error('Missing ready frame or invalid PNG dimensions.');
  }
  const { stats, camera, sceneQA } = frame;
  if (!stats.visiblePixels || !(stats.lumaDeviation > 0) || !(stats.meanLuma > 0)) {
    throw Error('The scene produced an empty or flat frame.');
  }
  const values = [...camera.position, ...camera.forward, ...camera.up, ...camera.projection];
  if (!values.every(Number.isFinite) || !(camera.verticalFov > 0 && camera.verticalFov < 180) ||
    !(camera.far > camera.near && camera.near > 0)) throw Error('Invalid perspective camera.');
  if (sceneQA?.ok === false) throw Error('Scene QA failed. Inspect window.__sceneQA for framing and geometry checks.');
}

export function validateSet(passes) {
  const reference = passes.final;
  const files = new Set();
  for (const name of PASSES) {
    const frame = passes[name];
    if (files.has(frame.sha256)) throw Error('Duplicate passes. Check the pass parameter in the scene.');
    files.add(frame.sha256);
    for (const property of ['camera', 'sceneQA', 'physics', 'backend']) {
      if (JSON.stringify(frame[property]) !== JSON.stringify(reference[property])) {
        throw Error('The ' + property + ' changed between final and ' + name + '.');
      }
    }
  }
}
