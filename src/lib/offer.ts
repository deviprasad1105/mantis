import { getSetting } from './db';

/** The automatic offer, changed in Admin → Settings: `percent` off once the bag, after any coupon, reaches `min` paise. 0 percent switches it off. */
export const offer = () => ({ percent: Number(getSetting('offer_percent', '10')) || 0, min: Number(getSetting('offer_min', '250000')) || 0 });
export const offerOn = (sum: number) => { const o = offer(); return o.percent && sum > 0 && sum >= o.min ? Math.round((sum * o.percent) / 100) : 0; };
/** Price of the coming discovery set, in paise. */
export const discoveryPrice = () => Number(getSetting('discovery_price', '49900')) || 0;
export const INSTAGRAM = 'https://www.instagram.com/mantisparfums/';
