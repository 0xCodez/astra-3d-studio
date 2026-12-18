export const DURATION = 8;

// Kinematic calibration. Sample absolute seconds so seeking never integrates
// from a previous frame. Replace this law with a solver if the brief needs one.
export function pose(subject, seconds) {
  const phase = (seconds % DURATION) * 2 * Math.PI / DURATION;
  subject.getObjectByName('Cradle').rotation.x = -.86 + .44 * Math.sin(phase);
  subject.getObjectByName('Bearing').rotation.y = -.5 + phase;
  subject.getObjectByName('Rotor').rotation.y = 3 * phase;
}
