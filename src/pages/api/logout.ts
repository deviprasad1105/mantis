import type { APIRoute } from 'astro';
import { endSession } from '../../lib/auth';
export const POST: APIRoute = (ctx) => { endSession(ctx.cookies); return ctx.redirect('/', 303); };
