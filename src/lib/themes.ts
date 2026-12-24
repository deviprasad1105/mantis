export type Garnish = { img: string; css: string };
export type Theme = {
  id: string; name: string; blurb: string; announcement: string;
  /** bg, raised surface, hairline, gold, bright gold, seasonal accent, text, muted text */
  c: { bg: string; up: string; line: string; gold: string; hi: string; accent: string; ink: string; dim: string };
  particle: 'dust' | 'petal' | 'snow' | 'firework' | 'spark' | 'rose' | 'star';
  /** Small pieces at the top right of inner pages. */
  garnish: Garnish[];
  /** Large pieces in the bottom corners of the home page. */
  corners?: Garnish[];
  /** The fragrance the home page opens on. */
  lead: string;
};
const c = (bg: string, up: string, line: string, gold: string, hi: string, accent: string, ink = '#f3ead7', dim = '#b3a68e') => ({ bg, up, line, gold, hi, accent, ink, dim });

// Every theme stays black and gold. The season only changes the undertone, the accent and what drifts past.
export const THEMES: Theme[] = [
  { id: 'signature', name: 'Signature', blurb: 'The bottle itself: matte black, foil gold, a little dust in the light.', announcement: '',
    c: c('#0b0a08', '#15130f', '#3a3122', '#d6a944', '#f5d78a', '#d6a944'), particle: 'dust', lead: 'golden-vanilla', garnish: [] },
  { id: 'sakura', name: 'Sakura', blurb: 'Rose-gold on plum black, with petals coming down.', announcement: 'Blossom season at Mantis',
    c: c('#0e080b', '#1b1015', '#45303a', '#dcab7c', '#f8d9c4', '#ef94b2'), particle: 'petal', lead: 'sakura', corners: [{ img: 'blossom', css: 'left:-70px;bottom:-60px;width:300px;rotate:-20deg' }, { img: 'blossom', css: 'left:170px;bottom:-50px;width:150px;rotate:50deg' }, { img: 'blossom', css: 'right:-60px;bottom:-70px;width:320px;rotate:30deg' }, { img: 'blossom', css: 'right:210px;bottom:-40px;width:130px;rotate:90deg' }], garnish: [
      { img: 'blossom', css: 'right:-34px;top:-28px;width:190px;rotate:20deg' }, { img: 'blossom', css: 'right:118px;top:-46px;width:104px;rotate:70deg' }, { img: 'blossom', css: 'right:-38px;top:122px;width:92px;rotate:130deg' }] },
  { id: 'christmas', name: 'Christmas', blurb: 'Evergreen black, gold berries, slow snow.', announcement: 'Merry Christmas from Mantis',
    c: c('#070c09', '#0f1712', '#2b3a2d', '#d9b04c', '#f8e09a', '#c23b3b'), particle: 'snow', lead: 'oudh-e-wardat', corners: [{ img: 'pine', css: 'left:-60px;bottom:-40px;width:400px;rotate:8deg' }, { img: 'ornament', css: 'left:200px;bottom:6px;width:104px;rotate:12deg' }, { img: 'pine', css: 'right:-60px;bottom:-40px;width:400px;rotate:-8deg;scale:-1 1' }, { img: 'ornament', css: 'right:190px;bottom:-14px;width:124px;rotate:-10deg' }], garnish: [
      { img: 'pine', css: 'right:-52px;top:-34px;width:270px;rotate:150deg' }, { img: 'pine', css: 'right:92px;top:-74px;width:210px;rotate:188deg' }, { img: 'ornament', css: 'right:64px;top:58px;width:74px' }] },
  { id: 'new-year', name: 'New Year', blurb: 'Midnight black and champagne, with gold fireworks.', announcement: 'Happy New Year from Mantis',
    c: c('#08080c', '#121219', '#34343f', '#dcc07a', '#fff0c4', '#f3e3b2'), particle: 'firework', lead: 'golden-vanilla', corners: [{ img: 'ornament', css: 'left:26px;bottom:-26px;width:150px;rotate:-14deg' }, { img: 'ornament', css: 'left:150px;bottom:-34px;width:96px;rotate:16deg' }, { img: 'ornament', css: 'right:30px;bottom:-26px;width:160px;rotate:12deg' }], garnish: [] },
  { id: 'diwali', name: 'Diwali', blurb: 'Lamp-lit maroon black, brass diyas, rising sparks.', announcement: 'Shubh Deepavali from Mantis',
    c: c('#0e0705', '#1c0f0a', '#4a2c1a', '#e5a437', '#ffd987', '#f07a2a'), particle: 'spark', lead: 'smoke', corners: [{ img: 'diya', css: 'left:30px;bottom:14px;width:210px' }, { img: 'diya', css: 'left:235px;bottom:4px;width:120px' }, { img: 'diya', css: 'right:30px;bottom:14px;width:210px;scale:-1 1' }, { img: 'diya', css: 'right:235px;bottom:4px;width:120px;scale:-1 1' }], garnish: [
      { img: 'diya', css: 'right:18px;top:4px;width:128px' }, { img: 'diya', css: 'right:142px;top:22px;width:74px;scale:-1 1' }] },
  { id: 'valentine', name: "Valentine's", blurb: 'Burgundy black, red roses, falling petals.', announcement: "For someone. Valentine's at Mantis",
    c: c('#0d0608', '#1a0c10', '#452029', '#d8a657', '#f7d9a0', '#d5334d'), particle: 'rose', lead: 'oudh-e-wardat', corners: [{ img: 'rose', css: 'left:-60px;bottom:-80px;width:310px;rotate:-20deg' }, { img: 'rose', css: 'left:190px;bottom:-50px;width:150px;rotate:60deg' }, { img: 'rose', css: 'right:-60px;bottom:-80px;width:310px;rotate:30deg' }], garnish: [
      { img: 'rose', css: 'right:-46px;top:-40px;width:200px;rotate:24deg' }, { img: 'rose', css: 'right:128px;top:-46px;width:100px;rotate:80deg' }] },
  { id: 'eid', name: 'Eid', blurb: 'Deep emerald black, pale gold, a moon and quiet stars.', announcement: 'Eid Mubarak from Mantis',
    c: c('#060b0a', '#0e1614', '#25403a', '#d9bb6a', '#f7e6ad', '#5fae93'), particle: 'star', lead: 'nightfall', corners: [{ img: 'diya', css: 'left:40px;bottom:14px;width:180px' }, { img: 'diya', css: 'right:40px;bottom:14px;width:180px;scale:-1 1' }], garnish: [
      { img: 'moon', css: 'right:26px;top:8px;width:104px;rotate:-24deg' }] },
];
export const themeOf = (id?: string | null) => THEMES.find((t) => t.id === id);
export const themeVars = (t: Theme) => Object.entries(t.c).map(([k, v]) => `--${k}:${v}`).join(';');
