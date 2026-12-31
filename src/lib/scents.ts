/** How each fragrance's world looks. Text, price and stock live in the database. */
export type Piece = { img: string; x: number; y: number; s: number; r?: number; d: number; blur?: number; front?: boolean; flip?: boolean };
export type Scent = { mode: number; juice: string; deep: string; glow: string; pieces: Piece[] };

// x / y: offset from the stage centre, s: width. Units are 1% of the stage height. d: parallax depth.
export const SCENTS: Record<string, Scent> = {
  'golden-vanilla': { mode: 0, juice: '#e6a02a', deep: '#1c1003', glow: '#a8690f', pieces: [
    { img: 'gold-splash', x: -18, y: 14, s: 44, d: 1.1 }, { img: 'vflower', x: 26.5, y: -24, s: 27, r: 14, d: 1.6 },
    { img: 'pods', x: 24, y: 20, s: 27, r: 26, d: 1.3 }, { img: 'vflower', x: -22, y: 30, s: 17, r: -30, d: 2.4, front: true },
    { img: 'vflower', x: -48, y: -39, s: 15, r: 50, d: 3, blur: 5 }] },
  sakura: { mode: 1, juice: '#f08fb0', deep: '#1a070f', glow: '#9c3a5c', pieces: [
    { img: 'blossom', x: -24.5, y: -23, s: 31, r: -12, d: 1.2 }, { img: 'blossom', x: 26, y: 5, s: 24, r: 40, d: 1.5 },
    { img: 'blossom', x: 22, y: 30, s: 20, r: 80, d: 2.3, front: true }, { img: 'sakura-petal', x: -26, y: 24, s: 9, r: 30, d: 2 },
    { img: 'sakura-petal', x: 35, y: -31, s: 8, r: -50, d: 2.2 }, { img: 'sakura-petal', x: -46, y: 41, s: 17, r: 110, d: 3.2, blur: 6 },
    { img: 'sakura-petal', x: -17, y: 30, s: 8, r: -80, d: 2.6, front: true }] },
  glacier: { mode: 2, juice: '#a493ea', deep: '#0a0815', glow: '#51429c', pieces: [
    { img: 'snow-drift', x: 0, y: 29, s: 88, d: .5 }, { img: 'snow-drift', x: 2, y: 38, s: 74, d: .8, front: true, flip: true },
    { img: 'snow-puff', x: 27, y: -23, s: 7, d: 1.9 }, { img: 'snow-puff', x: -27, y: -28, s: 5, d: 2.3 },
    { img: 'snow-puff', x: 23, y: 8, s: 4, d: 2.6, front: true }, { img: 'snow-puff', x: -48, y: -36, s: 15, d: 3.2, blur: 5 }] },
  hydrox: { mode: 3, juice: '#4a9fea', deep: '#030d18', glow: '#12538f', pieces: [
    { img: 'water-splash', x: -19, y: 11, s: 42, d: 1.2 }, { img: 'water-splash', x: 22, y: 25, s: 36, r: -14, d: 1.5, flip: true },
    { img: 'drops', x: 27.5, y: -23, s: 25, d: 2 }, { img: 'drops', x: -23, y: -35, s: 12, r: 90, d: 2.4 },
    { img: 'drops', x: -50, y: 41, s: 26, r: 40, d: 3.2, blur: 6 }] },
  'oudh-e-wardat': { mode: 6, juice: '#c5283f', deep: '#170407', glow: '#7a1526', pieces: [
    { img: 'rose', x: -22, y: 23, s: 36, r: -10, d: 1.2 }, { img: 'oud', x: 23.5, y: 14, s: 33, r: 10, d: 1.4 },
    { img: 'rose', x: 26, y: -27, s: 21, r: 60, d: 1.8 }, { img: 'rose-petal', x: -24, y: -26, s: 10, r: 20, d: 2.2 },
    { img: 'rose-petal', x: 19, y: 30, s: 11, r: 100, d: 2.6, front: true }, { img: 'rose-petal', x: -50, y: -39, s: 18, r: -40, d: 3.2, blur: 6 }] },
  'apple-mist': { mode: 4, juice: '#a6cf45', deep: '#0a1004', glow: '#4d6d18', pieces: [
    { img: 'apple', x: -24, y: 20, s: 32, r: -12, d: 1.2 }, { img: 'apple', x: 27, y: -20, s: 18, r: 18, d: 1.7 },
    { img: 'leaf', x: 26, y: 23, s: 15, r: 40, d: 1.9 }, { img: 'leaf', x: -24, y: -26, s: 11, r: -40, d: 2.2 },
    { img: 'leaf', x: 18, y: 30, s: 11, r: 110, d: 2.6, front: true }, { img: 'leaf', x: -50, y: 41, s: 20, r: 80, d: 3.2, blur: 6 }] },
  smoke: { mode: 5, juice: '#d98a55', deep: '#100a07', glow: '#6b3416', pieces: [
    { img: 'ember', x: -21.5, y: 26, s: 37, r: -6, d: 1.2 }, { img: 'ember', x: 25, y: 31, s: 30, r: 150, d: 1.6 },
    { img: 'oud', x: 28, y: -18, s: 22, r: 70, d: 1.8 }, { img: 'ember', x: -50, y: -39, s: 18, r: 80, d: 3.2, blur: 6 }] },
  nightfall: { mode: 7, juice: '#d8bd78', deep: '#07070f', glow: '#3a3a6b', pieces: [
    { img: 'moon', x: 4, y: -19, s: 56, d: .5 }, { img: 'onyx', x: -23, y: 23, s: 34, r: -14, d: 1.4 },
    { img: 'onyx', x: 27, y: 32, s: 22, r: 60, d: 2 }, { img: 'onyx', x: -50, y: -39, s: 18, r: 120, d: 3.2, blur: 6 }] },
};
export const scentOf = (slug: string) => SCENTS[slug] ?? SCENTS['golden-vanilla'];
