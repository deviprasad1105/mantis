// First-run catalogue. Once the site has started, edit products in Admin → Products instead.
// Prices are in paise (149900 = ₹1,499).
const p = (slug: string, name: string, family: string, tagline: string, top: string, heart: string, base: string, story: string) =>
  ({ slug, name, family, tagline, top, heart, base, story, price: 149900, stock: 25 });

export const SEED = [
  p('golden-vanilla', 'Golden Vanilla', 'Gourmand', 'Warm, slow, and poured like honey.', 'Saffron', 'Vanilla orchid', 'Vanilla pod, amber',
    'Vanilla with the sugar turned down and the lights turned low. It opens on a thread of saffron, then settles into split pods and amber.'),
  p('sakura', 'Sakura', 'Floral', 'Ten days of blossom, kept.', 'Cherry blossom', 'Peony', 'White musk, cedar',
    'Cherry blossom lasts about ten days on the branch. This is the ninth: petals already falling, the air soft, the wood still cool underneath.'),
  p('glacier', 'Glacier', 'Cool aromatic', 'The quiet inside blue ice.', 'Frosted mint', 'Lavender, iris', 'White musk, mineral amber',
    'Cold air first, sharp enough to wake you. Lavender and iris follow, pale violet and powder-dry, over clean mineral musk.'),
  p('hydrox', 'Hydrox', 'Aquatic', 'Straight in, no toe first.', 'Bergamot, sea salt', 'Marine accord', 'Driftwood',
    'The first second under water, when everything goes quiet and bright. Salt and bergamot on the surface, sun-dried driftwood below.'),
  p('oudh-e-wardat', 'Oudh-E-Wardat', 'Oriental floral', 'A rose laid on burning wood.', 'Damask rose', 'Oud', 'Amber, patchouli',
    'Oud and rose, the oldest argument in perfumery. Here neither one wins. Velvet petals open first; dark resinous wood holds them there.'),
  p('apple-mist', 'Apple Mist', 'Green fruity', 'An orchard before anyone is up.', 'Green apple', 'Wet leaves, jasmine', 'Soft musk',
    'Crisp green apple bitten at dawn, with the fog still on the grass. Bright and tart at first, then leafy, then barely there.'),
  p('smoke', 'Smoke', 'Smoky woods', 'What stays after the fire.', 'Black pepper', 'Burnt cedar', 'Leather, vetiver',
    'Not the flame but the coat you wore beside it. Pepper cracks first, then charred cedar, then leather that remembers the night.'),
  p('nightfall', 'Nightfall', 'Amber woods', 'For the hour the gold goes out.', 'Cardamom', 'Black iris', 'Amber, sandalwood',
    'The last line of light on the horizon, then the dark. Cardamom and iris at dusk, sandalwood and amber once the moon is up.'),
];
