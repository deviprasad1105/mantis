/** When each fragrance suits best, for "Shop by occasion", in display order. Hidden products drop out by themselves. */
export const MOMENTS: [slug: string, when: string][] = [
  ['glacier', 'Office'], ['nightfall', 'Date night'], ['oudh-e-wardat', 'Festival'], ['smoke', 'Party'],
  ['sakura', 'Every day'], ['golden-vanilla', 'Evening'], ['apple-mist', 'Summer'], ['hydrox', 'After the gym'],
];

// Pictures for notes we have artwork for. Any other note shows as a drop in the fragrance's own colour.
const ART: [RegExp, string][] = [
  [/vanilla orchid/i, 'vflower'], [/vanilla/i, 'pods'], [/cherry blossom|sakura/i, 'blossom'], [/rose/i, 'rose'],
  [/apple/i, 'apple'], [/oud|cedar|sandalwood|driftwood/i, 'oud'], [/leaves|mint|patchouli/i, 'leaf'], [/marine|water/i, 'water-splash'],
];
export const noteArt = (note: string) => ART.find(([re]) => re.test(note))?.[1];

/** The summoning scene: each fragrance's element, the line shown while it gathers, and what fills the air.
 *  `orb` is where the light sits in the guardian's hands, as a fraction of public/guardians/<slug>.webp. */
export type Air = 'gold' | 'petal' | 'snow' | 'bubble' | 'rose' | 'leaf' | 'ember' | 'star';
export const SUMMONS: Record<string, { element: string; gather: string; air: Air; orb: [x: number, y: number] }> = {
  'golden-vanilla': { element: 'Gold', gather: 'Gathering the amber light', air: 'gold', orb: [.38, .74] },
  sakura: { element: 'Blossom', gather: 'Gathering the petals', air: 'petal', orb: [.59, .72] },
  glacier: { element: 'Snow', gather: 'Gathering the snow', air: 'snow', orb: [.62, .71] },
  hydrox: { element: 'Water', gather: 'Gathering the tide', air: 'bubble', orb: [.5, .71] },
  'oudh-e-wardat': { element: 'Rose', gather: 'Gathering the roses', air: 'rose', orb: [.41, .72] },
  'apple-mist': { element: 'Orchard', gather: 'Gathering the mist', air: 'leaf', orb: [.6, .71] },
  smoke: { element: 'Ember', gather: 'Gathering the embers', air: 'ember', orb: [.43, .75] },
  nightfall: { element: 'Night', gather: 'Gathering the stars', air: 'star', orb: [.6, .73] },
};
export const summonOf = (slug: string) => SUMMONS[slug] ?? SUMMONS['golden-vanilla'];
