/// <reference types="astro/client" />
declare namespace App {
  interface Locals {
    user: import('./lib/auth').User | null;
    theme: import('./lib/themes').Theme;
    announcement: string;
    previewing: boolean;
    cart: Record<string, number>;
    coupon: string;
  }
}
