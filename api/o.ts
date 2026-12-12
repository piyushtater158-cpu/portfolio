/**
 * Email open-tracking pixel.
 *
 *   GET /api/o/<id>.gif
 *   GET /api/o/<id>
 *   GET /api/o?id=<id>
 *
 * Path forms are also served by `api/o/[id].ts`. `vercel.json` rewrites
 * `/api/o/:id` and `/api/o/:id.gif` here so a filesystem miss still hits
 * this function. Same edge runtime as `api/chat.ts`. Not served by `astro dev`.
 */
import { handleEmailOpen } from '../src/lib/email-open';

export const config = { runtime: 'edge' };

export default handleEmailOpen;
