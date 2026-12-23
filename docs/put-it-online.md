# Put it online

For the owner of a copy. The public copy runs on Vercel's free plan, set up in these five steps.

1. Take a Node host that lets a request run for 300 seconds, and read its rules on automated page reading. A run opens up to about 30 addresses.
2. Give it a shared store. On Vercel: Storage, Upstash, Redis, then connect it to the project. That sets the `KV_REST_API_` pair. Elsewhere, set `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`. Without a store the library works and a live run does not: the request that follows a run may reach another copy of the server, which has never heard of it.
3. Set a model key and `TAVILY_API_KEY`. Vercel takes the whole file: Settings, Environment Variables, Import .env. New settings count from the next deployment. `SITE_URL` is needed only behind a proxy. `/api/health` says what is switched on and whether the store answers.
4. Choose the limits. Live runs are limited to 5 an hour and 10 a day for each visitor, 30 a day and 120 a month for all. People in one office often share an address, so raise `RUNS_PER_IP_PER_HOUR`, `RUNS_PER_IP_PER_DAY`, `RUNS_PER_DAY` and `RUNS_PER_MONTH` for the days of a review. `LIVE_RUNS=off` stops them.
5. Run `npm run keys`, try a few apps, and compare the guides with the providers' pages. Add your runs to `docs/trials.md`, and correct what `README.md`, `docs/limits.md` and `app/checked/page.tsx` say about the first ones.

`vercel.json` makes Vercel ask `/api/health` once a day. Upstash [deletes a free database](https://upstash.com/docs/redis/help/faq) after about 30 days without a request.
