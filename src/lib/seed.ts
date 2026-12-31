// First-run catalogue. Once the site has started, edit products in Admin → Products instead.
// Prices are in paise (149900 = ₹1,499).
const p = (slug: string, name: string, family: string, tagline: string, top: string, heart: string, base: string, story: string) =>
  ({ slug, name, family, tagline, top, heart, base, story, price: 149900, stock: 25 });

export const SEED = [
  p('golden-vanilla', 'Golden Vanilla', 'Gourmand', 'Warm, slow, and poured like honey.', "Vanilla orchid, jasmine, golden rum", "Vanilla, tonka, spicy rose", "Sugared patchouli, musk, brown sugar, amber",
    "Vanilla orchid and golden rum poured over tonka and spicy rose, finished with brown sugar and amber. Warm, rich, and impossible to ignore up close."),
  p('sakura', 'Sakura', 'Floral', 'Ten days of blossom, kept.', "Strawberry, raspberry, bergamot, calone", "Pear, orange flower, jasmine", "Patchouli, white musk, ambrox, cedar",
    "Blossom-soft and luminous. Juicy strawberry and raspberry open over a clean floral heart, settling into white musk and cedar, gentle, but it stays with people."),
  p('glacier', 'Glacier', 'Cool aromatic', 'The quiet inside blue ice.', "Bergamot, cardamom, pineapple, papaya", "Jasmine, violet, rose, nutmeg", "Musk, amber",
    "Ice-cold confidence. Bergamot, cardamom and pineapple snap open fresh and bright, florals keep it polished, and musk-amber carries it clean through the day."),
  p('hydrox', 'Hydrox', 'Aquatic', 'Straight in, no toe first.', "Apple, bergamot, lemon, cinnamon", "Orange blossom, cardamom, plum", "Patchouli, grey amber, driftwood, musk",
    "Electric freshness with staying power. Apple, bergamot and lemon spark over orange blossom and plum, drying down to driftwood and grey amber."),
  p('oudh-e-wardat', 'Oudh-E-Wardat', 'Oriental floral', 'A rose laid on burning wood.', "Bergamot", "Jasmine, rose", "Sandalwood, amber, oakmoss, musk",
    "A regal rose-jasmine heart over sandalwood, amber and oakmoss. Dressed-up, composed, and made for evenings where presence matters."),
  p('apple-mist', 'Apple Mist', 'Green fruity', 'An orchard before anyone is up.', "Green apple, cucumber, grapefruit", "Magnolia, tuberose, lily of the valley, rose, violet", "Sandalwood, blonde woods, white amber, musk",
    "A green orchard after rain. Green apple, cucumber and grapefruit open sparkling-fresh, magnolia, tuberose, lily of the valley, rose and violet bloom through the middle, and sandalwood, blonde woods, white amber and musk keep it going."),
  p('smoke', 'Smoke', 'Smoky woods', 'What stays after the fire.', "Raspberry", "Incense", "Oud wood, benzoin balm",
    "The hero of the house. A dark, smoky extrait built around oud wood and incense, cut with raspberry so the darkness has an edge, the scent that announces you before a word is said."),
  p('nightfall', 'Nightfall', 'Amber woods', 'For the hour the gold goes out.', "Bergamot, lavandin, cinnamon, apple", "Muguet, orange blossom", "Patchouli, amber, vanilla, tonka",
    "Made for after dark. Spiced apple and lavandin give way to orange blossom, then a warm trail of amber, vanilla and tonka that draws people closer."),
];
