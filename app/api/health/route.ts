import { redisFrom } from '../../../lib/store.ts'
import { reply } from '../request.ts'

/** What is switched on, as yes or no. Never a value. */
export function GET() {
  const env = process.env, hosted = !!redisFrom(env)
  return reply({
    model: { anthropic: !!env.ANTHROPIC_API_KEY, gemini: !!env.GEMINI_API_KEY },
    search: { tavily: !!env.TAVILY_API_KEY, parallel: !!env.PARALLEL_API_KEY, exa: !!env.EXA_API_KEY, withoutKey: env.SEARCH_KEYLESS !== 'off' },
    store: { file: !hosted, upstash: hosted },
    liveRuns: env.LIVE_RUNS !== 'off',
  })
}
