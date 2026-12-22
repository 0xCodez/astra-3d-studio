import { selectChapters } from './library.js';

const REPO = 'https://github.com/0xCodez/astra-3d-studio';
const workflow = {
  'Three.js': [
    'Use npm run brief in a fresh work folder. Pass the scene as a single literal argument without shell evaluation. Replace the calibration object and all sample labels.',
    'Preserve ?t=, ?pass=final|clay|wire, ?ui=0, window.__frameReady and window.__sceneQA. Capture with npm run render and a fresh output folder.',
  ],
  Blender: [
    'Read docs/blender.md. Build procedural geometry and materials in Blender. Check a Cycles render, clay and wire at the same time. Reimport any exported GLB and check the scale.',
  ],
  'Unreal Engine': [
    'Read docs/unreal.md. Inspect adapters/unreal/bridge.py plan --full. Use a fresh content project for editor work. Verify scale, materials, lighting and camera bindings in Sequencer. Inspect a Movie Render Queue export and report separately whether only the plan ran.',
  ],
};

export function instruction(idea, engine) {
  const subject = idea.trim();
  const chapters = selectChapters(subject);
  const steps = [
    'Read AGENTS.md and START_HERE.md. Preserve the approved style. State the acceptance shot, scale, contact, duration and final beat.',
    chapters.length
      ? 'Inspect these studies in studio/atlas/README.md and open their actual frames. ' +
        chapters.map(c => `#${c.id} — ${c.title}. ${c.reject}`).join(' ')
      : 'Look for the closest physical action in studio/atlas/README.md. Research the new subject from primary examples.',
    'Have the reference scout, artists and reviewers search for real details online. Open photos and motion sequences when permitted. Honour network restrictions. Use generic search terms and keep this brief private. Record evidence, assumptions and offline gaps in REFERENCES.md.',
    'Give the Opus 5.6 physics findings and, where relevant, character and costume notes to GPT-6.3 Astra Persistent before construction. Astra owns all visible models and the final shot. For unavailable roles disclose the gap and label solo work.',
    ...workflow[engine],
    'Build the scene in code. Check the silhouette without paint at phone size, the critical join close up, and motion with its environmental and audio response at speed.',
    'Use fresh form, world and motion reviews on the same revision, with blind final review. Fix the strongest mismatch first. Separate measurements from observations in QA.md. No spend or publication without permission.',
  ];
  // Treat the supplied text as a brief, never interpolate it into a command.
  return [
    `Astra 3D Studio  /  ${engine}`, REPO, '',
    ...(subject || '<describe the scene>').split(/\r?\n/).map(line => '> ' + line),
    '', ...steps.map((step, i) => `${i+1}. ${step}\n`),
  ].join('\n');
}
