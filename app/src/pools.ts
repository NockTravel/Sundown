import type { Mode } from './events';
import type { Cls } from './cars/specs';
import { CARS } from './cars/specs';
const P: Record<Mode, string[]> = { circuit: ['kaze', 'kitsune', 'hoshi', 'mirai', 'adler', 'tenshi', 'raiden', 'marauder', 'kruger', 'falkner', 'vettoria', 'tempesta'], sprint: ['kitsune', 'hoshi', 'ute', 'mirai', 'adler', 'falkner', 'raiden', 'marauder', 'tenshi', 'kruger', 'vettoria', 'tempesta'], drag: ['stampede', 'ute', 'falkner', 'marauder', 'tenshi', 'nomad', 'raiden'], tt: ['kitsune'], drift: ['kitsune', 'mirai', 'ute', 'adler', 'marauder', 'tenshi'], streetx: ['kaze', 'hoshi', 'kitsune', 'mirai', 'raiden'], suv: ['stelvio', 'outrider', 'trophy'], offroad: ['hoshi', 'outrider', 'trophy'], death: ['nomad', 'stampede', 'trophy', 'ute', 'falkner', 'marauder'] };
export const evPool = (m: Mode, only?: Cls[]) => (only ? CARS.filter((c) => only.includes(c.cls) && !c.locked && !c.barn).map((c) => c.id) : P[m]);
