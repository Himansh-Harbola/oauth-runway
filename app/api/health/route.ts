import { redisFrom, store } from '../../../lib/store.ts'
import { reply } from '../request.ts'

/** What is switched on, as yes or no. Never a value. It also asks the storage one question: vercel.json calls this once a day, because Upstash deletes a free database that nobody asks for about 30 days. */
export async function GET() {
  const env = process.env, hosted = !!redisFrom(env), answers = await store().get('health').then(() => true, () => false)
  return reply({
    model: { anthropic: !!env.ANTHROPIC_API_KEY, gemini: !!env.GEMINI_API_KEY },
    search: { tavily: !!env.TAVILY_API_KEY, parallel: !!env.PARALLEL_API_KEY, exa: !!env.EXA_API_KEY, withoutKey: env.SEARCH_KEYLESS !== 'off' },
    store: { file: !hosted, upstash: hosted, answers },
    liveRuns: env.LIVE_RUNS !== 'off',
  })
}
