# Put it online

For the owner of a copy. Nothing in this project deploys itself.

1. Take a Node host that lets a request run for 300 seconds, and read its rules on automated page reading. A run opens up to about 30 addresses.
2. Set a model key, `TAVILY_API_KEY`, both Upstash values (or the `KV_REST_API_` pair that Vercel's storage sets) and `SITE_URL`. Without Upstash, runs go to the host's temporary folder: the library works, and a live guide can vanish.
3. Live runs are limited to 5 an hour and 10 a day for each visitor, 30 a day and 120 a month for all. People in one office often share an address, so raise `RUNS_PER_IP_PER_HOUR`, `RUNS_PER_IP_PER_DAY` and `RUNS_PER_DAY` for the days of a review. `LIVE_RUNS=off` stops them.
4. Run `npm run keys`, try a few apps, and compare the guides with the providers' pages.
5. When you have runs of your own, add them to `docs/trials.md`, and correct what `README.md`, `docs/limits.md` and `app/checked/page.tsx` say about the first ones.
