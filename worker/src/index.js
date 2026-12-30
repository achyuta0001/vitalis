// Runs the add-on by itself on made-up data. In your own Worker, swap sampleSource for your real functions.
import { createVitalis } from './vitalis.js';
import { sampleSource } from '../../core/sample.mjs';

const vitalis = createVitalis({ source: () => sampleSource() });

export default {
  async fetch(request, env) {
    return (await vitalis.fetch(request, env)) ?? new Response('Not found', { status: 404 });
  },
  async scheduled(event, env, ctx) {
    ctx.waitUntil(vitalis.morning(env));
  },
};
