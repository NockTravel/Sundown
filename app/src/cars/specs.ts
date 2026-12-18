// Every car, engine and part. Makes are invented; shapes and numbers follow the classes of real cars that inspired them.
import { clamp, curve } from '../util';
export type Cls = 'tuner' | 'muscle' | 'euro' | 'exotic' | 'suv' | 'offroad';
export type Drive = 'FWD' | 'RWD' | 'AWD';
export interface Shape {
  L: number; W: number; H: number; wb: number; fo: number; tr: number; gc: number;      // length, width, height, wheelbase, front overhang, tyre radius, clearance
  noseY: number; hoodY: number; deckY: number; tailY: number; cowl: number; f1: number; f2: number; f3: number; // heights; windscreen base/top, roof end, rear glass base as fractions of length
  gw: number; tum: number; nw: number; tw: number; lean: number; leanR: number; hip: number; flare: number; drop: number; box: number;
  doors: 2 | 4; door: [number, number]; front: string; rear: string; bed?: [number, number]; quarter?: boolean; tyre?: number;
}
export interface Car {
  id: string; make: string; model: string; year: string; cls: Cls; price: number; tier: number; mass: number; drive: Drive; engine: string; bay: string[]; gears: number; grip: number; blurb: string;
  front: number; colour: string; shape: Shape; locked?: boolean; barn?: boolean;
}
const S = (o: Partial<Shape> & Pick<Shape, 'L' | 'W' | 'H' | 'wb' | 'fo'>): Shape => ({
  tr: 0.32, gc: 0.15, noseY: 0.68, hoodY: 0.9, deckY: 0.95, tailY: 0.93, cowl: 0.33, f1: 0.48, f2: 0.67, f3: 0.83, gw: 0.9, tum: 0.2, nw: 0.8, tw: 0.84, lean: 0.12, leanR: 0.08, hip: 0.02, flare: 0.02, drop: 0.075, box: 0.3,
  doors: 2, door: [0.36, 0.63], front: 'jdm', rear: 'bar', ...o,
});
export const CARS: Car[] = [
  { id: 'kaze', make: 'Kaze', model: 'Civetta R', year: '98', cls: 'tuner', price: 9500, tier: 1, mass: 1090, drive: 'FWD', engine: 'i4vt', bay: ['i4vt', 'k20', 'k24t', 'rot13'], gears: 5, grip: 0.96, front: 0.62, colour: '#e8e4d8', blurb: 'Screaming little hot hatch. Light, cheap and better in corners than it has any right to be.',
    shape: S({ L: 4.1, W: 1.7, H: 1.36, wb: 2.62, fo: 0.78, tr: 0.3, noseY: 0.68, hoodY: 0.89, deckY: 0.97, tailY: 0.95, cowl: 0.29, f1: 0.45, f2: 0.84, f3: 0.975, door: [0.32, 0.62], rear: 'hatch', front: 'slim', lean: 0.1 }) },
  { id: 'kitsune', make: 'Hayato', model: 'Kitsune SX', year: '99', cls: 'tuner', price: 14000, tier: 1, mass: 1240, drive: 'RWD', engine: 'sr20', bay: ['sr20', 'rb26', 'jz3', 'ls3', 'rot13'], gears: 6, grip: 0.95, front: 0.54, colour: '#2f6fd0', blurb: 'The drift school. Turbo four, rear drive, takes every engine anyone has ever wanted to put in it.',
    shape: S({ L: 4.45, W: 1.73, H: 1.26, wb: 2.53, fo: 0.93, noseY: 0.62, hoodY: 0.86, deckY: 0.91, tailY: 0.92, cowl: 0.33, f1: 0.49, f2: 0.665, f3: 0.82, door: [0.36, 0.66], front: 'blade', rear: 'split', lean: 0.16 }) },
  { id: 'hoshi', make: 'Hoshi', model: 'Rallye STX', year: '04', cls: 'tuner', price: 19000, tier: 2, mass: 1430, drive: 'AWD', engine: 'ej25', bay: ['ej25', 'fa24', 'h6b', 'ls3'], gears: 6, grip: 1.0, front: 0.58, colour: '#1d3f9e', blurb: 'All-paw flat four with a rally stage in its blood. Home on tarmac, happier on dirt.',
    shape: S({ L: 4.41, W: 1.74, H: 1.43, wb: 2.54, fo: 0.94, gc: 0.17, noseY: 0.72, hoodY: 0.95, deckY: 1.0, tailY: 0.99, cowl: 0.31, f1: 0.45, f2: 0.69, f3: 0.835, doors: 4, door: [0.35, 0.55], front: 'rally', rear: 'block', flare: 0.035 }) },
  { id: 'mirai', make: 'Hikari', model: 'Rotor-7', year: '95', cls: 'tuner', price: 27000, tier: 3, mass: 1270, drive: 'RWD', engine: 'rot13', bay: ['rot13', 'rot20', 'jz3', 'ls3'], gears: 5, grip: 1.02, front: 0.5, colour: '#f2c21b', blurb: 'All curves and revs. Twin-rotor, near-perfect balance, and it never stops pulling.',
    shape: S({ L: 4.28, W: 1.77, H: 1.22, wb: 2.43, fo: 0.95, noseY: 0.56, hoodY: 0.81, deckY: 0.88, tailY: 0.89, cowl: 0.37, f1: 0.52, f2: 0.63, f3: 0.87, gw: 0.86, tum: 0.26, nw: 0.74, tw: 0.8, hip: 0.05, flare: 0.03, box: 0.1, door: [0.4, 0.66], front: 'popup', rear: 'oval', lean: 0.2, leanR: 0.14 }) },
  { id: 'raiden', make: 'Hayato', model: 'Raiden GT-4', year: '00', cls: 'tuner', price: 46000, tier: 4, mass: 1540, drive: 'AWD', engine: 'rb26', bay: ['rb26', 'jz3', 'vr38'], gears: 6, grip: 1.05, front: 0.56, colour: '#274690', blurb: 'Straight-six twin turbo and clever all-wheel drive. The car other cars were afraid of.',
    shape: S({ L: 4.6, W: 1.79, H: 1.35, wb: 2.665, fo: 0.9, tr: 0.335, noseY: 0.7, hoodY: 0.92, deckY: 0.99, tailY: 0.99, cowl: 0.335, f1: 0.48, f2: 0.67, f3: 0.8, hip: 0.035, flare: 0.04, door: [0.365, 0.655], front: 'gtr', rear: 'quad', lean: 0.07 }) },
  { id: 'tenshi', make: 'Toramaru', model: 'Tenshi RZ', year: '97', cls: 'tuner', price: 52000, tier: 4, mass: 1510, drive: 'RWD', engine: 'jz3', bay: ['jz3', 'rb26', 'ls7', 'vr38'], gears: 6, grip: 1.03, front: 0.53, colour: '#e2571c', blurb: 'The ten-second legend. Iron-block straight six that shrugs off four-figure power.',
    shape: S({ L: 4.52, W: 1.82, H: 1.26, wb: 2.55, fo: 0.95, tr: 0.335, noseY: 0.62, hoodY: 0.87, deckY: 0.93, tailY: 0.95, cowl: 0.37, f1: 0.52, f2: 0.65, f3: 0.9, gw: 0.87, tum: 0.24, nw: 0.76, tw: 0.82, hip: 0.06, flare: 0.03, box: 0.12, door: [0.4, 0.675], front: 'bug', rear: 'quadbar', lean: 0.18, leanR: 0.12 }) },
  { id: 'stampede', make: 'Bronson', model: 'Stampede 440', year: '69', cls: 'muscle', price: 24000, tier: 2, mass: 1720, drive: 'RWD', engine: 'bb72', bay: ['bb72', 'hemi', 'ls7', 'coyote'], gears: 4, grip: 0.88, front: 0.57, colour: '#16181b', blurb: 'Big block, big bonnet, small interest in corners. Own the quarter mile.',
    shape: S({ L: 5.08, W: 1.95, H: 1.34, wb: 2.97, fo: 0.98, tr: 0.345, gc: 0.17, noseY: 0.82, hoodY: 0.93, deckY: 0.96, tailY: 0.94, cowl: 0.385, f1: 0.49, f2: 0.6, f3: 0.85, gw: 0.86, tum: 0.2, nw: 0.93, tw: 0.92, hip: 0.05, flare: 0.015, box: 0.6, drop: 0.06, door: [0.4, 0.655], front: 'slot', rear: 'fullbar', lean: -0.05, leanR: 0.05 }) },
  { id: 'marauder', make: 'Bronson', model: 'Marauder SC', year: '18', cls: 'muscle', price: 49000, tier: 4, mass: 1790, drive: 'RWD', engine: 'coyote', bay: ['coyote', 'hemi', 'ls7', 'sc62'], gears: 6, grip: 0.98, front: 0.54, colour: '#b3161b', blurb: 'The modern muscle car. Same attitude, and now it turns.',
    shape: S({ L: 4.79, W: 1.93, H: 1.37, wb: 2.72, fo: 0.93, tr: 0.355, noseY: 0.84, hoodY: 0.99, deckY: 1.03, tailY: 1.04, cowl: 0.365, f1: 0.5, f2: 0.65, f3: 0.85, gw: 0.86, tum: 0.25, nw: 0.88, tw: 0.88, hip: 0.06, flare: 0.03, box: 0.4, drop: 0.09, door: [0.4, 0.68], front: 'muscle', rear: 'tribar', lean: 0.02, quarter: true }) },
  { id: 'ute', make: 'Holloway', model: 'Larrikin Ute SS', year: '06', cls: 'muscle', price: 21000, tier: 2, mass: 1650, drive: 'RWD', engine: 'ls2', bay: ['ls2', 'ls3', 'ls7', 'sc62', 'barra'], gears: 6, grip: 0.92, front: 0.58, colour: '#c8ff1e', blurb: 'Half sedan, half ute, all V8. Carries the tools to work on Friday and the tyres home on Sunday.',
    shape: S({ L: 5.06, W: 1.9, H: 1.46, wb: 3.0, fo: 0.9, tr: 0.345, noseY: 0.74, hoodY: 0.95, deckY: 1.0, tailY: 1.0, cowl: 0.3, f1: 0.42, f2: 0.5, f3: 0.575, gw: 0.88, flare: 0.03, door: [0.335, 0.56], front: 'aussie', rear: 'ute', bed: [0.6, 0.965], lean: 0.1 }) },
  { id: 'falkner', make: 'Falkner', model: 'XR Barra', year: '08', cls: 'muscle', price: 23000, tier: 2, mass: 1740, drive: 'RWD', engine: 'barra', bay: ['barra', 'coyote', 'ls3', 'sc62'], gears: 6, grip: 0.95, front: 0.55, colour: '#f05a12', blurb: 'Four doors and a turbo six that built a country full of sleepers.',
    shape: S({ L: 4.95, W: 1.87, H: 1.44, wb: 2.84, fo: 0.92, tr: 0.345, noseY: 0.74, hoodY: 0.96, deckY: 1.04, tailY: 1.04, cowl: 0.31, f1: 0.445, f2: 0.67, f3: 0.8, doors: 4, door: [0.345, 0.53], front: 'aussie', rear: 'split', flare: 0.025 }) },
  { id: 'nomad', make: 'Falkner', model: 'Nomad Pursuit', year: '74', cls: 'muscle', price: 64000, tier: 4, mass: 1680, drive: 'RWD', engine: 'sc62', bay: ['sc62', 'hemi', 'ls7', 'coyote'], gears: 4, grip: 0.93, front: 0.58, colour: '#0e0f11', blurb: 'An outback pursuit coupe from the bad years. Built for long roads and short tempers.',
    shape: S({ L: 4.82, W: 1.97, H: 1.36, wb: 2.82, fo: 0.92, tr: 0.345, gc: 0.17, noseY: 0.8, hoodY: 0.95, deckY: 0.97, tailY: 0.95, cowl: 0.38, f1: 0.49, f2: 0.6, f3: 0.84, gw: 0.86, tum: 0.24, nw: 0.88, tw: 0.88, hip: 0.06, flare: 0.05, box: 0.45, door: [0.4, 0.66], front: 'wedge70', rear: 'fullbar', lean: 0.12 }) },
  { id: 'adler', make: 'Adler', model: 'Dritte Sport', year: '03', cls: 'euro', price: 29000, tier: 3, mass: 1495, drive: 'RWD', engine: 's54', bay: ['s54', 's65', 'jz3', 'ls3'], gears: 6, grip: 1.03, front: 0.51, colour: '#8fa3ad', blurb: 'Razor-edged straight-six coupe. The one the others in its class are measured against.',
    shape: S({ L: 4.49, W: 1.8, H: 1.36, wb: 2.73, fo: 0.8, tr: 0.335, noseY: 0.7, hoodY: 0.92, deckY: 0.98, tailY: 0.98, cowl: 0.325, f1: 0.475, f2: 0.67, f3: 0.825, hip: 0.035, flare: 0.04, door: [0.355, 0.65], front: 'twin', rear: 'ell', lean: 0.09 }) },
  { id: 'kruger', make: 'Krüger', model: 'Achter Turbo', year: '93', cls: 'euro', price: 68000, tier: 4, mass: 1420, drive: 'RWD', engine: 'flat6t', bay: ['flat6t', 'flat6na', 'ej25'], gears: 6, grip: 1.08, front: 0.39, colour: '#3c6e4f', blurb: 'Engine behind the rear axle, where physics says it should not be. Brake straight, power early, trust it.',
    shape: S({ L: 4.28, W: 1.82, H: 1.28, wb: 2.3, fo: 0.96, tr: 0.325, noseY: 0.62, hoodY: 0.84, deckY: 0.86, tailY: 0.8, cowl: 0.32, f1: 0.46, f2: 0.57, f3: 0.93, gw: 0.84, tum: 0.27, nw: 0.7, tw: 0.78, hip: 0.1, flare: 0.04, box: 0.05, door: [0.36, 0.62], front: 'frog', rear: 'band', lean: 0.2, leanR: 0.16, quarter: true }) },
  { id: 'vettoria', make: 'Vettoria', model: 'Otto Corsa', year: '15', cls: 'exotic', price: 165000, tier: 5, mass: 1430, drive: 'RWD', engine: 'v8it', bay: ['v8it', 'v12it'], gears: 7, grip: 1.16, front: 0.42, colour: '#c40d12', blurb: 'Mid-engined Italian V8 built by people who think 8,000 rpm is an opening bid.',
    shape: S({ L: 4.55, W: 1.97, H: 1.18, wb: 2.65, fo: 1.06, tr: 0.35, gc: 0.12, noseY: 0.55, hoodY: 0.79, deckY: 0.9, tailY: 0.92, cowl: 0.255, f1: 0.45, f2: 0.55, f3: 0.86, gw: 0.8, tum: 0.26, nw: 0.8, tw: 0.88, hip: 0.07, flare: 0.04, box: 0.15, door: [0.32, 0.56], front: 'italia', rear: 'round2', lean: 0.26, leanR: 0.06 }) },
  { id: 'tempesta', make: 'Tempesta', model: 'Furia V12', year: '19', cls: 'exotic', price: 310000, tier: 6, mass: 1575, drive: 'AWD', engine: 'v12it', bay: ['v12it', 'w16'], gears: 7, grip: 1.2, front: 0.43, colour: '#7a2bd6', blurb: 'A wedge of noise and bad decisions. The fastest way to be noticed by every cop in Shinsei.',
    shape: S({ L: 4.72, W: 2.06, H: 1.13, wb: 2.7, fo: 1.08, tr: 0.355, gc: 0.11, noseY: 0.47, hoodY: 0.72, deckY: 0.94, tailY: 0.93, cowl: 0.235, f1: 0.45, f2: 0.55, f3: 0.88, gw: 0.76, tum: 0.28, nw: 0.86, tw: 0.92, hip: 0.07, flare: 0.04, box: 0.5, door: [0.31, 0.55], front: 'wedge', rear: 'ypsilon', lean: 0.3, leanR: -0.04 }) },
  { id: 'stelvio', make: 'Adler', model: 'Kurier Sport', year: '20', cls: 'suv', price: 58000, tier: 3, mass: 2150, drive: 'AWD', engine: 's63', bay: ['s63', 'sc62'], gears: 8, grip: 0.98, front: 0.52, colour: '#20262c', blurb: 'Two tonnes of twin-turbo school run. Wins arguments at the lights.',
    shape: S({ L: 4.85, W: 1.99, H: 1.72, wb: 2.95, fo: 0.87, tr: 0.39, gc: 0.22, noseY: 0.96, hoodY: 1.14, deckY: 1.22, tailY: 1.2, cowl: 0.275, f1: 0.41, f2: 0.86, f3: 0.975, gw: 0.9, tum: 0.2, doors: 4, door: [0.315, 0.52], front: 'twin', rear: 'hatch', flare: 0.045, quarter: true, drop: 0.1 }) },
  { id: 'outrider', make: 'Toramaru', model: 'Outrider 80', year: '96', cls: 'offroad', price: 26000, tier: 2, mass: 2200, drive: 'AWD', engine: 'td42', bay: ['td42', 'barra', 'ls3', 'jz3'], gears: 5, grip: 0.86, front: 0.53, colour: '#c9b48a', blurb: 'Will cross a continent, tow a house and outlive you. The default answer in the outback.',
    shape: S({ L: 4.78, W: 1.94, H: 1.9, wb: 2.85, fo: 0.82, tr: 0.425, gc: 0.33, noseY: 1.1, hoodY: 1.2, deckY: 1.26, tailY: 1.24, cowl: 0.285, f1: 0.36, f2: 0.95, f3: 0.985, gw: 0.94, tum: 0.11, nw: 0.9, tw: 0.93, doors: 4, door: [0.32, 0.53], front: 'truck', rear: 'posts', flare: 0.055, box: 0.7, lean: 0.03, leanR: 0.02, quarter: true, tyre: 0.29 }) },
  { id: 'trophy', make: 'Bronson', model: 'Trophy Raider', year: '21', cls: 'offroad', price: 72000, tier: 4, mass: 2280, drive: 'AWD', engine: 'hemi', bay: ['hemi', 'sc62', 'coyote'], gears: 8, grip: 0.9, front: 0.56, colour: '#2459c4', blurb: 'Long-travel desert truck. Corrugations, washouts and jumps are all just road.',
    shape: S({ L: 5.5, W: 2.12, H: 1.9, wb: 3.35, fo: 0.98, tr: 0.45, gc: 0.38, noseY: 1.16, hoodY: 1.28, deckY: 1.3, tailY: 1.3, cowl: 0.29, f1: 0.385, f2: 0.545, f3: 0.575, gw: 0.9, tum: 0.16, nw: 0.92, tw: 0.95, doors: 4, door: [0.315, 0.455], front: 'raptor', rear: 'posts', bed: [0.595, 0.97], flare: 0.09, box: 0.6, lean: 0.03, tyre: 0.32 }) },
  // ---- barn finds: never sold, only found
  { id: 'hakone', make: 'Hayato', model: 'Hakone 2000 GT', year: '71', cls: 'tuner', price: 78000, tier: 3, mass: 1080, drive: 'RWD', engine: 's20', bay: ['s20', 'sr20', 'rb26', 'jz3'], gears: 5, grip: 0.97, front: 0.54, colour: '#c8ccd0', blurb: 'The grandfather of every fast thing out of Shinsei. Square, light and desperately cool.', barn: true,
    shape: S({ L: 4.33, W: 1.67, H: 1.36, wb: 2.57, fo: 0.78, tr: 0.31, noseY: 0.76, hoodY: 0.89, deckY: 0.93, tailY: 0.9, cowl: 0.36, f1: 0.475, f2: 0.655, f3: 0.8, gw: 0.9, tum: 0.17, nw: 0.94, tw: 0.93, box: 0.7, lean: -0.04, leanR: 0.02, hip: 0.03, flare: 0.045, drop: 0.06, door: [0.385, 0.645], front: 'quadbox', rear: 'quad' }) },
  { id: 'shinju', make: 'Toramaru', model: 'Shinju GT', year: '67', cls: 'tuner', price: 240000, tier: 4, mass: 1120, drive: 'RWD', engine: 's20', bay: ['s20', 's54', 'jz3'], gears: 5, grip: 0.98, front: 0.5, colour: '#f4f1e6', blurb: 'Fewer were built than you have fingers and toes, give or take a village. Long bonnet, tiny cabin.', barn: true,
    shape: S({ L: 4.18, W: 1.61, H: 1.17, wb: 2.33, fo: 0.87, tr: 0.31, noseY: 0.6, hoodY: 0.8, deckY: 0.82, tailY: 0.78, cowl: 0.42, f1: 0.535, f2: 0.63, f3: 0.9, gw: 0.84, tum: 0.28, nw: 0.7, tw: 0.76, box: 0.05, lean: 0.2, leanR: 0.14, hip: 0.07, flare: 0.02, door: [0.44, 0.66], front: 'round', rear: 'oval' }) },
  { id: 'kabine', make: 'Krüger', model: 'Kabine', year: '57', cls: 'euro', price: 120000, tier: 2, mass: 820, drive: 'RWD', engine: 'f4old', bay: ['f4old', 'ej25', 'flat6na'], gears: 4, grip: 0.95, front: 0.43, colour: '#7fa7a3', blurb: 'Weighs nothing, has no power, embarrasses everyone through a tight corner anyway.', barn: true,
    shape: S({ L: 3.96, W: 1.67, H: 1.3, wb: 2.1, fo: 0.9, tr: 0.32, noseY: 0.6, hoodY: 0.83, deckY: 0.84, tailY: 0.72, cowl: 0.34, f1: 0.455, f2: 0.58, f3: 0.9, gw: 0.82, tum: 0.28, nw: 0.64, tw: 0.66, box: 0.0, lean: 0.24, leanR: 0.22, hip: 0.06, flare: 0.02, door: [0.38, 0.62], front: 'round', rear: 'oval' }) },
  { id: 'sovereign', make: 'Holloway', model: 'Sovereign GTS', year: '68', cls: 'muscle', price: 95000, tier: 3, mass: 1430, drive: 'RWD', engine: 'v8old', bay: ['v8old', 'ls3', 'ls7', 'sc62', 'barra'], gears: 4, grip: 0.92, front: 0.56, colour: '#d8a51d', blurb: 'The one your uncle had, sold for two thousand dollars, and has never stopped talking about.', barn: true,
    shape: S({ L: 4.6, W: 1.82, H: 1.37, wb: 2.82, fo: 0.8, tr: 0.335, noseY: 0.78, hoodY: 0.92, deckY: 0.95, tailY: 0.91, cowl: 0.35, f1: 0.465, f2: 0.62, f3: 0.84, gw: 0.87, tum: 0.22, nw: 0.9, tw: 0.88, box: 0.5, lean: 0.02, leanR: 0.08, hip: 0.05, flare: 0.02, drop: 0.06, door: [0.375, 0.645], front: 'quadbox', rear: 'bar' }) },
  { id: 'notte', make: 'Vettoria', model: 'Notte 365', year: '70', cls: 'exotic', price: 380000, tier: 5, mass: 1380, drive: 'RWD', engine: 'v12old', bay: ['v12old', 'v12it', 'v8it'], gears: 5, grip: 1.02, front: 0.51, colour: '#8f1018', blurb: 'Front-engined V12 from when the brochure simply said "fast". A coast-to-coast record holder in spirit.', barn: true,
    shape: S({ L: 4.43, W: 1.78, H: 1.23, wb: 2.4, fo: 0.95, tr: 0.335, noseY: 0.57, hoodY: 0.84, deckY: 0.86, tailY: 0.82, cowl: 0.42, f1: 0.54, f2: 0.64, f3: 0.9, gw: 0.85, tum: 0.27, nw: 0.78, tw: 0.82, box: 0.2, lean: 0.22, leanR: 0.1, hip: 0.05, flare: 0.02, door: [0.44, 0.67], front: 'popup', rear: 'quad' }) },
  { id: 'farmhand', make: 'Bronson', model: 'Farmhand', year: '56', cls: 'muscle', price: 56000, tier: 2, mass: 1520, drive: 'RWD', engine: 'v8old', bay: ['v8old', 'ls3', 'hemi', 'sc62', 'td42'], gears: 4, grip: 0.86, front: 0.58, colour: '#5f8f86', blurb: 'Hauled apples for thirty years, then hid from retirement. Takes a blower like it was born for it.', barn: true,
    shape: S({ L: 4.75, W: 1.9, H: 1.7, wb: 2.92, fo: 0.8, tr: 0.36, gc: 0.22, noseY: 0.98, hoodY: 1.13, deckY: 1.1, tailY: 1.1, cowl: 0.32, f1: 0.4, f2: 0.5, f3: 0.545, gw: 0.84, tum: 0.2, nw: 0.82, tw: 0.92, box: 0.15, lean: 0.06, leanR: 0.02, hip: 0.08, flare: 0.07, drop: 0.1, door: [0.345, 0.52], front: 'round', rear: 'posts', bed: [0.57, 0.97] }) },
  { id: 'rallye', make: 'Adler', model: 'Rallye S1', year: '85', cls: 'euro', price: 210000, tier: 4, mass: 1090, drive: 'AWD', engine: 'i5t', bay: ['i5t', 's65', 'rb26'], gears: 5, grip: 1.02, front: 0.55, colour: '#f1efe6', blurb: 'Built for a rally class so fast it was cancelled. Anti-lag, box arches and no sense of mercy.', barn: true,
    shape: S({ L: 4.24, W: 1.86, H: 1.36, wb: 2.22, fo: 0.98, tr: 0.33, gc: 0.19, noseY: 0.72, hoodY: 0.91, deckY: 1.0, tailY: 0.99, cowl: 0.36, f1: 0.48, f2: 0.66, f3: 0.86, gw: 0.84, tum: 0.19, nw: 0.93, tw: 0.95, box: 0.85, lean: 0.05, leanR: 0.02, hip: 0.02, flare: 0.085, door: [0.395, 0.64], front: 'quadbox', rear: 'block' }) },
  { id: 'vanrig', make: 'Kaze', model: 'Hauler', year: '12', cls: 'suv', price: 0, tier: 0, mass: 2100, drive: 'RWD', engine: 'i4vt', bay: [], gears: 5, grip: 0.8, front: 0.5, colour: '#e9e9e4', blurb: '', locked: true,
    shape: S({ L: 4.9, W: 1.88, H: 1.98, wb: 2.9, fo: 0.8, tr: 0.33, gc: 0.2, noseY: 0.98, hoodY: 1.16, deckY: 1.2, tailY: 1.2, cowl: 0.12, f1: 0.27, f2: 0.96, f3: 0.99, gw: 0.95, tum: 0.09, nw: 0.86, tw: 0.95, doors: 4, door: [0.2, 0.4], front: 'slim', rear: 'posts', box: 0.6 }) },
];
export const carById = (id: string) => CARS.find((c) => c.id === id)!;

// ---------------------------------------------------------------- engines. kW at the crank, Nm peak. `kind` drives the sound.
export interface Engine { id: string; name: string; kind: 'i4' | 'i6' | 'v8' | 'v8f' | 'v12' | 'f4' | 'f6' | 'rot' | 'v6' | 'w16' | 'd6'; kw: number; nm: number; red: number; mass: number; turbo: number; cost: number; note: string; peak: number }
export const ENGINES: Record<string, Engine> = Object.fromEntries(([
  ['i4vt', '1.8 VTC four', 'i4', 138, 180, 8600, 140, 0, 0, 'Factory high-revving four.', 0.78],
  ['k20', '2.0 VTC four', 'i4', 165, 210, 8600, 145, 0, 4500, 'The classic hot-hatch swap: bolts in, revs to the moon.', 0.75],
  ['k24t', '2.4 turbo four', 'i4', 310, 480, 7800, 165, 1, 15500, 'Built block and a big turbo. More than front tyres can use.', 0.6],
  ['sr20', '2.0 turbo four', 'i4', 184, 275, 7500, 150, 1, 0, 'Tough iron-liner turbo four. Every drifter learned on one.', 0.6],
  ['ej25', '2.5 flat-four turbo', 'f4', 221, 400, 7000, 155, 1, 0, 'Uneven headers, unmistakable burble.', 0.55],
  ['fa24', '2.4 flat-four turbo', 'f4', 285, 480, 7000, 150, 1, 12500, 'The newer flat four, with stronger internals.', 0.5],
  ['h6b', '3.6 flat six', 'f6', 265, 400, 7200, 190, 0, 13500, 'Six-cylinder conversion from the wagon range.', 0.6],
  ['rot13', '1.3 twin-rotor turbo', 'rot', 206, 314, 8500, 130, 1, 8000, 'Tiny, light and happiest above 6,000.', 0.68],
  ['rot20', '2.0 triple-rotor turbo', 'rot', 390, 560, 9000, 170, 1, 34000, 'Three rotors and twin turbos. Sounds like nothing else alive.', 0.62],
  ['rb26', '2.6 twin-turbo six', 'i6', 250, 400, 8200, 245, 1, 18500, 'Individual throttles, two turbos, a touring car legend.', 0.6],
  ['jz3', '3.0 twin-turbo six', 'i6', 265, 450, 7400, 230, 1, 17500, 'The unkillable iron six. The default answer to "more power".', 0.58],
  ['barra', '4.0 turbo six', 'i6', 300, 560, 6600, 235, 1, 11000, 'Aussie family-car six that laughs at boost.', 0.45],
  ['s54', '3.2 individual-throttle six', 'i6', 252, 365, 8000, 217, 0, 0, 'Six throttle bodies and a metallic howl.', 0.65],
  ['s65', '4.0 high-rev V8', 'v8f', 309, 400, 8400, 202, 0, 22000, 'Lighter than the six it replaces, and revs higher.', 0.6],
  ['s63', '4.4 twin-turbo V8', 'v8', 441, 750, 7200, 229, 1, 0, 'Hot-vee turbos. Endless shove.', 0.4],
  ['ls2', '6.0 pushrod V8', 'v8', 307, 530, 6500, 210, 0, 0, 'Factory muscle.', 0.6],
  ['ls3', '6.2 pushrod V8', 'v8', 325, 570, 6600, 205, 0, 12000, 'Compact, light and cheap. It fits in everything, so it goes in everything.', 0.6],
  ['ls7', '7.0 race V8', 'v8', 377, 637, 7000, 206, 0, 26000, 'Dry sump, titanium rods, huge cubes.', 0.62],
  ['sc62', '6.2 supercharged V8', 'v8', 430, 750, 6600, 240, 2, 31000, 'Blower whine you can hear two suburbs away.', 0.5],
  ['coyote', '5.0 quad-cam V8', 'v8', 338, 556, 7500, 200, 0, 13000, 'Modern four-cam that loves to rev.', 0.58],
  ['bb72', '7.2 big block V8', 'v8', 280, 650, 5600, 305, 0, 0, 'Four hundred and forty cubes of old iron.', 0.52],
  ['hemi', '6.4 hemi V8', 'v8', 362, 644, 6400, 240, 0, 18500, 'Crate engine with the famous heads.', 0.62],
  ['flat6t', '3.6 flat-six turbo', 'f6', 265, 520, 6800, 240, 1, 0, 'Air cooled, single turbo, waits a beat then hits.', 0.58],
  ['flat6na', '4.0 flat-six race', 'f6', 368, 460, 9000, 190, 0, 46000, 'Naturally aspirated race engine with 9,000 rpm on the dial.', 0.7],
  ['v8it', '4.5 flat-plane V8', 'v8f', 425, 540, 9000, 180, 0, 0, 'Flat-plane crank. Screams.', 0.66],
  ['v12it', '6.5 V12', 'v12', 544, 720, 8500, 235, 0, 88000, 'Twelve cylinders, no turbos, no apologies.', 0.68],
  ['w16', '8.0 quad-turbo W16', 'w16', 820, 1250, 6800, 400, 1, 260000, 'Sixteen cylinders. Four turbos. Ten radiators.', 0.4],
  ['vr38', '3.8 twin-turbo V6', 'v6', 408, 630, 7100, 276, 1, 42000, 'The modern supercar-killer, built by hand.', 0.5],
  ['s20', '2.0 twin-cam six', 'i6', 132, 190, 7600, 190, 0, 0, 'A racing engine with number plates.', 0.7],
  ['f4old', '1.6 pushrod flat-four', 'f4', 70, 130, 5600, 110, 0, 0, 'Seventy kilowatts and a great deal of optimism.', 0.6],
  ['v8old', '5.3 carbureted V8', 'v8', 190, 420, 5600, 250, 0, 0, 'Four-barrel, points ignition, smells wonderful.', 0.55],
  ['v12old', '4.4 six-carb V12', 'v12', 262, 431, 7700, 230, 0, 0, 'Six twin-choke carburettors, all slightly disagreeing.', 0.7],
  ['i5t', '2.1 turbo five', 'v6', 331, 480, 8000, 160, 1, 0, 'Off-beat five-cylinder bark and a turbo the size of a bucket.', 0.66],
  ['td42', '4.2 turbo-diesel six', 'd6', 150, 520, 4200, 330, 1, 0, 'Idles up cliffs.', 0.42],
] as [string, string, Engine['kind'], number, number, number, number, number, number, string, number][]).map(([id, name, kind, kw, nm, red, mass, turbo, cost, note, peak]) => [id, { id, name, kind, kw, nm, red, mass, turbo, cost, note, peak }]));

// ---------------------------------------------------------------- the build: everything the player can change
export interface Build {
  car: string; engine: string; tune: number; boost: number; gearbox: number; tyres: number; susp: number; brakes: number; weight: number; nitro: number; armour: number; weapon: number;
  kit: number; spoiler: number; hood: number; wheels: number; rimCol: string; ride: number; camber: number; exhaust: number; roof: number; tint: number; glow: string;
  paint: string; finish: number; vinyl: number; vinylCol: string; num: string; own?: string[]; worn?: number;
}
export const stock = (car: string): Build => { const c = carById(car); return { car, engine: c.engine, tune: 0, boost: 0, gearbox: 0, tyres: c.cls === 'offroad' ? 3 : 0, susp: 0, brakes: 0, weight: 0, nitro: 0, armour: 0, weapon: 0, kit: 0, spoiler: 0, hood: 0, wheels: c.cls === 'muscle' ? 1 : c.cls === 'offroad' ? 5 : c.cls === 'exotic' ? 4 : 0, rimCol: '#b9bdc2', ride: 0, camber: 0, exhaust: 0, roof: 0, tint: 1, glow: '', paint: c.colour, finish: 0, vinyl: 0, vinylCol: '#ffffff', num: '27' }; };
export interface Opt { n: string; cost: number; d?: string }
const o = (n: string, cost: number, d?: string): Opt => ({ n, cost, d });
export const PERF: Record<string, { label: string; opts: Opt[]; mult?: boolean }> = {
  tune: { label: 'Engine build', opts: [o('Stock', 0), o('Street tune', 1800, 'Intake, exhaust and a remap. +12% power'), o('Sport internals', 5200, 'Cams, rods, pistons. +26% power, more revs'), o('Race build', 12500, 'Fully blueprinted. +42% power')], mult: true },
  boost: { label: 'Forced induction', opts: [o('Factory', 0), o('Turbo kit', 4800, '+22% power, comes on late'), o('Supercharger', 5600, '+18% power, instant'), o('Big single turbo', 13500, '+45% power, serious lag')], mult: true },
  gearbox: { label: 'Gearbox', opts: [o('Stock', 0), o('Short shift', 1200, 'Faster changes'), o('Close-ratio six', 3800, 'Keeps it on the boil'), o('Sequential', 9500, 'Changes in a blink')], mult: true },
  tyres: { label: 'Tyres', opts: [o('Street', 0), o('Semi-slick', 2600, '+10% grip on tarmac, poor on dirt'), o('Drift compound', 1600, 'Slides early, holds the angle'), o('All-terrain', 1800, 'Made for dirt, vague on tarmac'), o('Race slick', 7200, '+18% grip on tarmac, hopeless on dirt')], mult: true },
  susp: { label: 'Suspension', opts: [o('Stock', 0), o('Lowering springs', 900, 'Less roll'), o('Coilovers', 3400, 'Sharper turn-in'), o('Long travel', 4200, 'Soaks up jumps and ruts')], mult: true },
  brakes: { label: 'Brakes', opts: [o('Stock', 0), o('Sport pads', 700), o('Big six-pots', 2900), o('Carbon ceramic', 8800)], mult: true },
  weight: { label: 'Weight', opts: [o('Full interior', 0), o('Stripped', 1100, '-5% weight'), o('Caged and stripped', 3900, '-9% weight'), o('Carbon panels', 11000, '-14% weight')], mult: true },
  nitro: { label: 'Nitrous', opts: [o('None', 0), o('50 shot', 1400), o('100 shot', 3600), o('Twin bottle', 8200)] },
  armour: { label: 'Armour', opts: [o('None', 0), o('Steel plate', 4000, 'Takes a beating, weighs 120 kg'), o('Full death race', 12000, 'Plates, ram and cage. 260 kg')] },
  weapon: { label: 'Weapons', opts: [o('None', 0), o('Twin guns', 6000, 'Only live in death races'), o('Guns and launcher', 15000, 'Only live in death races')] },
};
export const LOOK: Record<string, { label: string; opts: Opt[] }> = {
  kit: { label: 'Body kit', opts: [o('Stock', 0), o('Street kit', 1500, 'Lip, skirts and rear apron'), o('Widebody', 6500, 'Moulded wide arches, deeper bumpers'), o('Bolt-on wide', 9500, 'Riveted over-fenders, big splitter and canards'), o('Underground', 4800, 'Early-2000s show kit: huge vents and deep skirts')] },
  spoiler: { label: 'Spoiler', opts: [o('None', 0), o('Ducktail', 400), o('Lip', 350), o('Street wing', 900), o('GT wing', 2200, 'Adds high-speed grip'), o('Swan-neck race wing', 4800, 'Adds the most high-speed grip'), o('Double decker', 1600)] },
  hood: { label: 'Bonnet', opts: [o('Stock', 0), o('Vented', 700), o('Scoop', 900), o('Carbon vented', 1900), o('Shaker', 1700), o('Blower through bonnet', 5200)] },
  wheels: { label: 'Wheels', opts: [o('Five spoke', 0), o('Muscle five', 900), o('Mesh', 1300), o('Six spoke', 1500), o('Split ten', 2600), o('Steel off-road', 600), o('Deep dish', 2200), o('Turbofan', 3100), o('Spinners', 2800)] },
  exhaust: { label: 'Exhaust', opts: [o('Stock', 0), o('Cannon', 500), o('Twin', 900), o('Quad', 1500), o('Side pipes', 1300)] },
  roof: { label: 'Roof and gear', opts: [o('None', 0), o('Carbon roof', 1800), o('Roof scoop', 600), o('Rack and light bar', 1500), o('Expedition: bullbar, snorkel, rack', 3600)] },
  ride: { label: 'Ride height', opts: [o('Stock', 0), o('Low', 300), o('Slammed', 600), o('Lifted', 1200), o('High lift', 2600)] },
  camber: { label: 'Camber', opts: [o('Stock', 0), o('A little', 100), o('Show', 200)] },
  tint: { label: 'Glass', opts: [o('Clear', 0), o('Light smoke', 0), o('Limo', 200), o('Blue mirror', 400), o('Gold mirror', 400)] },
  finish: { label: 'Finish', opts: [o('Gloss', 0), o('Metallic', 400), o('Matte', 900), o('Pearl', 1400), o('Chrome', 4000), o('Candy', 1800)] },
  vinyl: { label: 'Vinyl', opts: [o('None', 0), o('Twin stripes', 300), o('Side slash', 400), o('Tribal', 600), o('Race number', 400), o('Two tone', 500), o('Circuit', 700), o('Speed shards', 700), o('Dragon wave', 900)] },
};
export const GLOWS = ['', '#19e0ff', '#ff2fb3', '#58ff3c', '#8a4dff', '#ff3b1f', '#ffd21f', '#ffffff'];
export const PAINTS = ['#f2f2ee', '#8f979e', '#17191c', '#c8141a', '#e2571c', '#f2c21b', '#a8e01c', '#1f8a4c', '#0f6f78', '#1c7fe0', '#1b2f86', '#7a2bd6', '#e0409a', '#5b1420', '#6b4a2b', '#c9b48a'];

export interface Stats {
  mass: number; kw: number; nm: number; red: number; gears: number[]; final: number; grip: number; gripR: number; dirt: number; df: number; drag: number; brake: number; shift: number; drive: Drive; front: number; wb: number; tr: number; nitro: number; hp: number; peak: number; lag: number;
  top: number; zero: number; rating: number; travel: number; roll: number; track: number; L: number; W: number; kind: Engine['kind']; turbo: number; h: number;
}
export function statsOf(b: Build): Stats {
  const c = carById(b.car), e = ENGINES[b.engine], e0 = ENGINES[c.engine], s = c.shape;
  const boost = [0, 0.22, 0.18, 0.45][b.boost], tune = [0, 0.12, 0.26, 0.42][b.tune];
  const mass = (c.mass + (e.mass - e0.mass) + (b.boost ? 25 : 0)) * [1, 0.95, 0.91, 0.86][b.weight] + [0, 120, 260][b.armour] + (b.weapon ? 40 * b.weapon : 0) + (b.roof === 4 ? 70 : 0);
  const wr = b.worn ? 0.62 : 1, kw = e.kw * wr * (1 + tune) * (1 + boost), nm = e.nm * wr * (1 + tune * 0.85) * (1 + boost), red = e.red * [1, 1.02, 1.05, 1.08][b.tune];
  const wing = [0, 0.05, 0.04, 0.1, 0.24, 0.34, 0.12][b.spoiler], kit = [0, 0.05, 0.1, 0.16, 0.06][b.kit], wide = b.kit === 2 || b.kit === 3 ? 0.035 : 0;
  const ty = [[1, 1, 0.66], [1.1, 1.1, 0.5], [1.0, 0.9, 0.55], [0.9, 0.9, 0.93], [1.18, 1.18, 0.4]][b.tyres], g = c.grip * (b.worn ? 0.88 : 1) + wide + [0, 0.015, 0.04, 0][b.susp];
  const cda = (0.3 + (s.H - 1.2) * 0.22) * s.W * s.H * 0.86 + wing * 0.35;
  const top = Math.min(118, Math.cbrt((kw * 1000 * 0.74) / (0.5 * 1.2 * cda)));
  const ng = Math.max(c.gears, b.gearbox >= 2 ? 6 : 0), first = 15.5 + top * 0.02, gears: number[] = []; // speed at redline in each gear, m/s
  for (let i = 0; i < ng; i++) gears.push(first * Math.pow((top * 1.06) / first, Math.pow(i / (ng - 1), b.gearbox >= 2 ? 0.86 : 0.93)));
  const grip = g * ty[0], tr = s.tr * (b.ride >= 3 ? 1.06 : 1), pw = kw / (mass / 1000);
  const launch = Math.min(1, (c.drive === 'AWD' ? 1 : c.drive === 'RWD' ? 0.64 + (0.5 - c.front) * 0.5 : 0.58) * grip);
  const zero = 100 / 3.6 / (launch * 9.8) * 0.62 + (mass * 27.8 * 27.8 / 2) / (kw * 1000 * 0.82) + [0.45, 0.35, 0.25, 0.1][b.gearbox];
  const rating = Math.round(clamp(pw / 560) * 430 + clamp((grip - 0.75) / 0.75) * 330 + clamp(top / 112) * 190 + [0, 10, 25, 45][b.brakes] + (wing + kit) * 90 + b.nitro * 12);
  return { mass, kw, nm, red, gears, final: 1, grip: g * ty[0], gripR: g * ty[1], dirt: ty[2] * (c.cls === 'offroad' ? 1.04 : c.id === 'hoshi' ? 1.05 : 1) + (b.susp === 3 ? 0.05 : 0), df: wing + kit, drag: cda, brake: [1, 1.08, 1.18, 1.28][b.brakes], shift: [0.34, 0.24, 0.17, 0.07][b.gearbox], drive: c.drive, front: c.front, wb: s.wb, tr, nitro: b.worn ? 0 : b.nitro, hp: 100 + [0, 70, 150][b.armour] + (mass - 1200) * 0.03,
    peak: e.peak, lag: Math.min(1, (e.turbo === 1 ? 0.45 : 0) + [0, 0.35, 0, 0.75][b.boost]), top, zero, rating, travel: c.cls === 'offroad' ? 0.28 : b.susp === 3 ? 0.22 : 0.12, roll: [1, 0.8, 0.6, 1.25][b.susp] * (s.H / 1.35), track: s.W * 0.84, L: s.L, W: s.W, kind: e.kind, turbo: Math.max(e.turbo === 2 || b.boost === 2 ? 2 : 0, e.turbo === 1 || b.boost === 1 || b.boost === 3 ? 1 : 0), h: s.H };
}
/** Torque as a share of peak across the rev range. */
const shapeCurve = new Map<number, (x: number) => number>();
export const torqueAt = (peak: number, x: number) => { let f = shapeCurve.get(peak); if (!f) shapeCurve.set(peak, f = curve([[0, 0.55], [peak * 0.5, 0.84], [peak, 1], [Math.min(0.95, peak + 0.25), 0.95], [1, 0.82], [1.08, 0.1]])); return f(x); };
