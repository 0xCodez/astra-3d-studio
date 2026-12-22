import { basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BriefError, createBrief } from './brief-project.mjs';
import { doctor } from './brief-doctor.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const [action, ...args] = process.argv.slice(2);
const help = `Astra 3D Studio

npm run doctor [-- --json]
npm run brief -- "<scene idea>" [--slug <slug>]

The brief command creates a new work folder with a calibration scene.
It never contacts an AI service or replaces an existing scene.`;

function main() {
  if (!action || action === '--help' || action === '-h' || args[0] === '--help') {
    console.log(help);
  } else if (action === 'doctor') {
    if (args.length && (args.length !== 1 || args[0] !== '--json')) {
      throw new BriefError('The only doctor option is --json.');
    }
    const report = doctor(root);
    if (args[0] === '--json') console.log(JSON.stringify(report, null, 2));
    else {
      console.log('Astra 3D Studio  /  local availability');
      for (const check of report.checks) {
        console.log(`  ${check.scope.padEnd(9)} ${check.name.padEnd(20)} ${check.detail}`);
      }
      console.log(report.ok ? 'Core tools found.' : 'Check the Node version and install project dependencies with npm ci.');
    }
    if (!report.ok) process.exitCode = 1;
  } else if (action === 'brief') {
    const folder = createBrief(root, args);
    console.log(`Created ${folder}/BRIEF.md
Start with the examples in BRIEF.md and record the evidence in ${folder}/REFERENCES.md.
This is a calibration scene. An artist or agent still needs to build your idea.
Preview with npm run dev and open /${folder}/
Capture with npm run render -- ${folder} --out ../${basename(folder)}-proof`);
  } else throw new BriefError(help);
}

try {
  main();
} catch (error) {
  if (error instanceof BriefError) {
    console.error(error.message);
    process.exitCode = 2;
  } else {
    console.error('Could not finish the local operation. Check permissions and use a new slug after a partial write.');
    process.exitCode = 1;
  }
}
