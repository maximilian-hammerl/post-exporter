import { version } from '../../package.json';
import type { Labels } from './label';
import { formatDate } from './subtitle';

/** Also tells which version created a file if someone reports a problem with it */
export const PROGRAM = `Post Exporter ${version}`;

/** Creates the last line of a file, for example `Exportiert mit Post Exporter 3.0.1 am 27.12.2026` */
export function createFooter(labels: Labels): string {
  // In Swedish, dates are written like `2026-12-27`
  return labels.exportedWith(PROGRAM, formatDate(new Date().toLocaleDateString('sv')));
}
