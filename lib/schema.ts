import { z } from 'zod'

/** Every shape that is saved, sent to a model or shown on a page. One file, so a rule can only be written once. */

export const AUDIENCES = ['me', 'pilot', 'everyone'] as const
export type Audience = (typeof AUDIENCES)[number]
export const AUDIENCE_WORDS: Record<Audience, string> = { me: 'Just me', pilot: 'First customers', everyone: 'Anyone' }

/** How a provider lets other people's accounts connect. Only the first one means there is an app to create and get approved. */
export const OUTCOMES = ['own_app', 'self_registering', 'api_key_only', 'server_to_server', 'per_customer', 'not_found'] as const
export type Outcome = (typeof OUTCOMES)[number]
export const LEVELS = ['self_serve', 'limited', 'review_first', 'gated', 'no_review_found', 'unclear'] as const
export type Level = (typeof LEVELS)[number]
export const LEVEL_WORDS: Record<Level, string> = {
  self_serve: 'Self-serve', limited: 'Works with limits', review_first: 'Review first',
  gated: 'Company or partner only', no_review_found: 'No review found', unclear: 'Unclear',
}

/** What we ask of every provider. The text is shown to the model and reused as headings. */
export const QUESTIONS = {
  create_app: 'where and how to create the OAuth app, with menu and field names',
  prerequisites: 'accounts, plans, roles, domains, policies or assets needed first',
  redirect_rules: 'rules for redirect or callback URLs',
  scopes: 'which permissions are open, sensitive, restricted or by request',
  pre_review_access: 'who can connect to the app before it is reviewed or published: only its owner, the owner\'s own team or organisation, testers added by hand, or anyone',
  limits_before_review: 'caps on users, installs, request rate, features or time before approval',
  review_trigger: 'what makes a review necessary, optional, automatic or unnecessary',
  review_steps: 'what to submit and what reviewers check',
  review_time: 'how long the provider takes to review, verify or approve, and what pauses or restarts it',
  rejection_reasons: 'why submissions are rejected, and what happens after a rejection',
  eligibility: 'who may apply (company, partner, region, paid licence), and routes closed to new applicants',
  cost: 'fees charged by the provider or by required assessors',
  irreversible: 'choices that cannot be changed later',
  common_errors: 'exact error text or failure, its cause and fix',
  token_lifetime: 'how long access and refresh tokens last, and what makes a user connect again',
  rate_limits: 'request limits that apply after approval, or to every app',
  renewal: 'repeat reviews, yearly checks, expiry of an approval',
  ai_rules: 'rules for AI products, agents, model training or data use',
  agent_access: 'ways to create or configure the app by API, CLI, manifest or pre-filled link',
  auth_type: 'whether the API uses OAuth on behalf of users, only an API key, server-to-server access, or a client that each customer\'s administrator creates',
} as const
export type Question = keyof typeof QUESTIONS
export const QUESTION_KEYS = Object.keys(QUESTIONS) as [Question, ...Question[]]
/** These decide what a developer is told to do, so a second model call challenges them. */
export const JUDGED: Question[] = ['auth_type', 'pre_review_access', 'review_trigger', 'review_time', 'review_steps', 'limits_before_review', 'eligibility', 'cost', 'irreversible', 'ai_rules']
/** If one of these is still open after the first pass, it gets a second look, in this order. */
export const GAP_ORDER: Question[] = ['pre_review_access', 'review_trigger', 'review_time', 'limits_before_review', 'eligibility']
export const GATES = ['payment', 'plan', 'eligibility', 'customer_admin'] as const
export type Gate = (typeof GATES)[number]

export const UNITS = ['minute', 'hour', 'day', 'business_day', 'week', 'month', 'year', 'user', 'workspace', 'install', 'connection', 'request', 'currency'] as const
export const Quantity = z.object({ min: z.number().nullable(), max: z.number().nullable(), unit: z.enum(UNITS), per: z.string().max(40).nullable() })
export type Quantity = z.infer<typeof Quantity>

/** For "who can connect before a review": without one, only once approved, or not at all. */
export const ACCESS = ['before_review', 'after_review', 'closed'] as const

export const RawClaim = z.object({
  question: z.enum(QUESTION_KEYS),
  audience: z.enum([...AUDIENCES, 'all']),
  appliesTo: z.string().min(2).max(200),
  product: z.string().max(80).nullable(),
  statement: z.string().min(8).max(300),
  /** Never shortened: a shorter quote proves less. The checker throws out one that is too long. */
  quote: z.string().min(8),
  pageId: z.string(),
  quantity: Quantity.nullable(),
  polarity: z.enum(['asserts', 'denies']),
  access: z.enum(ACCESS).nullable(),
  pageDate: z.string().nullable(),
  speaker: z.enum(['staff', 'user', 'unknown']).nullable(),
})
export type RawClaim = z.infer<typeof RawClaim>
export const Extraction = z.object({ claims: z.array(RawClaim) })

export const SOURCE_KINDS = ['official', 'official_blog', 'official_forum', 'official_unconfirmed', 'composio', 'reported'] as const
export type SourceKind = (typeof SOURCE_KINDS)[number]
export const VIA = ['direct', 'markdown', 'search_copy'] as const

export const Claim = RawClaim.omit({ pageId: true }).extend({
  id: z.string(), url: z.string(), finalUrl: z.string(), pageTitle: z.string(),
  sourceKind: z.enum(SOURCE_KINDS), sourceDate: z.string().nullable(), via: z.enum(VIA), fetchedAt: z.string(), pageHash: z.string(), context: z.string(),
  support: z.enum(['yes', 'narrowed', 'not_checked']), supportNote: z.string().nullable(),
  check: z.string().nullable(),
})
export type Claim = z.infer<typeof Claim>

export const Observation = z.object({
  id: z.string(), kind: z.enum(['attempt', 'probe', 'portal']), audience: z.enum([...AUDIENCES, 'all']),
  statement: z.string(), detail: z.string(), observedAt: z.string(), logRef: z.string(),
  /** How far an attempt got. Null for probes and screens we only looked at. */
  reached: z.enum(['created', 'consent_screen', 'authorised', 'token']).nullable(),
  notTested: z.string().nullable(),
})
export type Observation = z.infer<typeof Observation>

export const STEP_OWNER = {
  account_signup: 'you', legal_accept: 'you', payment: 'you', identity_check: 'you', sales_contact: 'you',
  submit_review: 'you', copy_secret: 'you', choose_irreversible: 'you',
  /** A person has to sign in and press Allow. */
  test_connection: 'agent_prepares',
  console_form: 'agent_prepares', record_demo: 'agent_prepares', domain_proof: 'agent_prepares', answer_reviewer: 'agent_prepares', draft_text: 'agent_prepares',
  /** The agent builds a prefilled link. Whoever opens it is signed in and presses the button. */
  api_create: 'agent', prefilled_link: 'agent_prepares', write_code: 'agent', composio_config: 'agent',
  provider_review: 'provider', customer_admin: 'customer',
} as const
export type StepKind = keyof typeof STEP_OWNER
export type Owner = (typeof STEP_OWNER)[StepKind]
export const STEP_REASON: Partial<Record<StepKind, string>> = {
  account_signup: 'sign-in', legal_accept: 'legal terms', payment: 'payment', identity_check: 'identity or company check',
  sales_contact: 'a conversation with the provider', submit_review: 'a submit that starts the review', copy_secret: 'a secret', choose_irreversible: 'a choice you may not be able to undo',
}

/** Our estimate of hands-on minutes, one visible table. A timed attempt replaces a row for that app. */
export const WORK_MINUTES = {
  create_account: [5, 15], create_app_console: [10, 20], create_app_manifest: [5, 10], redirect_and_scopes: [10, 20],
  first_connection: [10, 30], domain_proof: [15, 30], privacy_policy_and_ai_disclosure: [30, 120], listing_text_and_images: [60, 180],
  demo_video_or_test_account: [30, 60], technical_documents: [60, 240], reviewer_questions: [60, 240], security_assessment: [240, 2400], partner_application: [30, 120],
  promote_to_production: [30, 60], pilot_installs: [0, 0],
} as const
export type WorkItem = keyof typeof WORK_MINUTES
export const WORK_WORDS: Record<WorkItem, string> = {
  create_account: 'an account', create_app_console: 'creating the app', create_app_manifest: 'creating the app from a manifest', redirect_and_scopes: 'the redirect address and the permissions',
  first_connection: 'the first connection', domain_proof: 'proving that a domain is yours', privacy_policy_and_ai_disclosure: 'a privacy policy', listing_text_and_images: 'the texts and pictures of a listing',
  demo_video_or_test_account: 'a demo video or a test account', technical_documents: 'technical documents', reviewer_questions: 'the reviewer\'s questions', security_assessment: 'a security assessment', partner_application: 'a partner application',
  promote_to_production: 'the move to production', pilot_installs: 'the first installs',
}

/** Limits describe the page. They are never sent to a model provider, and repair.ts shortens what is too long instead of losing it. */
const Ids = z.array(z.string()).max(20)
const text = (most: number) => z.string().max(most)
const Cited = z.object({ text: text(240), claimIds: Ids })
const CitedFor = Cited.extend({ audience: z.enum(AUDIENCES) })

export const DraftRoutes = z.object({
  outcome: z.enum(OUTCOMES), outcomeClaimIds: Ids,
  fork: z.object({ question: text(140), claimIds: Ids, options: z.array(z.object({ label: text(60), key: text(24) })).min(2).max(3) }).nullable(),
  routes: z.array(z.object({
    audience: z.enum(AUDIENCES), variant: z.string().nullable(), providerName: text(80),
    exists: z.enum(['yes', 'no', 'unclear']),
    creation: z.enum(['open', 'needs_paid_plan', 'company_or_partner_only', 'closed', 'unclear']),
    review: z.enum(['not_needed', 'automatic', 'optional_lifts_limit', 'needed_above_cap', 'needed_before_outside_users', 'unclear']),
    limitKind: z.enum(['users', 'rate', 'time', 'environment', 'features', 'none']),
    gates: z.array(z.object({ kind: z.enum(GATES), claimIds: Ids })),
    summary: text(240), summaryClaimIds: Ids, accessClaimIds: Ids, eligibilityClaimIds: Ids, limitClaimIds: Ids, reviewClaimIds: Ids, costClaimIds: Ids, waitStageClaimIds: Ids,
    workItems: z.array(z.enum(Object.keys(WORK_MINUTES) as [WorkItem, ...WorkItem[]])).max(12),
  })).max(9),
  otherRoutes: z.array(Cited).max(12), startEarly: z.array(CitedFor).max(12), clockNotes: z.array(CitedFor).max(12),
  conflicts: z.array(z.object({ topic: text(160), claimIds: Ids.min(2) })).max(8),
})
export type DraftRoutes = z.infer<typeof DraftRoutes>
export type DraftRoute = DraftRoutes['routes'][number]

/** The limits on these lists only stop a model that runs away. The first one was 28, and it cut the end off Google's 35 steps without a word. */
export const DraftSteps = z.object({
  /** carriesOver: wider audiences need this step too. False for a key, a private app or a project that can never serve customers. */
  steps: z.array(z.object({ audience: z.enum(AUDIENCES), carriesOver: z.boolean().default(true), variant: z.string().nullable(), kind: z.enum(Object.keys(STEP_OWNER) as [StepKind, ...StepKind[]]),
    title: text(90), detail: text(640), doneWhen: text(160), claimIds: Ids })).max(60),
  blockers: z.array(z.object({ symptom: text(160), errorText: text(160).nullable(), cause: text(240), fix: text(240), claimIds: Ids, cost: z.enum(['dead_end', 'weeks', 'hours', 'minutes']) })).max(20),
  cannotUndo: z.array(Cited).max(16), aiRules: z.array(Cited).max(16),
})
export type DraftSteps = z.infer<typeof DraftSteps>

/** Everything below is worked out by code from the claims and the draft. No model writes here, so no list has a limit: a provider with many rules has many facts. */
const Found = z.array(z.string())
export const Computed = z.object({
  routes: z.array(z.object({
    audience: z.enum(AUDIENCES), variant: z.string().nullable(), level: z.enum(LEVELS), because: Found, signLine: z.string(), notTested: z.string().nullable(),
    /** How many outsiders can connect before the review, when the provider gives a number. */
    cap: z.object({ max: z.number(), unit: z.string(), claimId: z.string() }).nullable(),
    gates: z.array(z.object({ kind: z.enum(GATES), claimIds: Found })),
    work: z.object({ min: z.number(), max: z.number(), basis: z.enum(['estimate', 'part_timed']) }),
    wait: z.object({ needed: z.enum(['no', 'optional', 'yes', 'unknown']), published: z.boolean(), unpublished: z.number().default(0), totalMaxDays: z.number().nullable(), longer: z.string().optional(), vague: z.string().optional(),
      stages: z.array(z.object({ claimId: z.string(), min: z.number().nullable(), max: z.number().nullable(), unit: z.string(), usual: z.boolean().optional(), rough: z.boolean().optional(), first: z.boolean().optional() })) }),
  })),
  conflicts: z.array(z.object({ topic: z.string(), claimIds: Found, by: z.enum(['writer', 'code']) })),
  /** Facts the page lists whether or not the writer used them. Timing holds every sentence about review time that is not a wait stage. */
  alwaysShown: z.object({ aiRules: Found, cannotUndo: Found, timing: Found }),
  removed: z.array(z.object({ where: z.string(), text: z.string(), reason: z.string() })),
  /** Minutes that we measured in a setup of our own, and the kinds of work they stand for. */
  timed: z.object({ minutes: z.number(), covers: z.array(z.string()) }).optional(),
})
export type Computed = z.infer<typeof Computed>

export const Coverage = z.object({
  searches: z.array(z.object({ provider: z.string(), query: z.string(), ok: z.boolean(), results: z.number(), reason: z.string().nullable() })),
  pages: z.array(z.object({ url: z.string(), title: z.string(), status: z.number(), via: z.string(), sourceKind: z.enum(SOURCE_KINDS), words: z.number(), reason: z.string().nullable() })),
  developerHosts: z.array(z.object({ url: z.string(), answered: z.boolean() })),
  createAppSourced: z.boolean(), reviewSearchSucceeded: z.boolean(), unreadReviewPage: z.boolean(),
  judged: z.boolean(), switches: z.array(z.string()), skipped: z.array(z.string()), seconds: z.number(),
})
export type Coverage = z.infer<typeof Coverage>

/** The saved guide: one record behind the page, the Markdown copy and the JSON copy. */
export const Guide = z.object({
  id: z.string(), slug: z.string(), version: z.literal(1),
  /** "recorded": real searches and real pages, with model answers collected by hand because no key was set. */
  status: z.enum(['library', 'live', 'recorded', 'partial', 'rules_only']),
  producer: z.string(), createdAt: z.string(),
  /** When code last matched every quote to its live page. */
  quotesMatchedAt: z.string().nullable(),
  /** The second model that tried to disprove the facts. Facts added after that pass were not covered by it. Null for live guides. */
  challengedBy: z.string().nullable(),
  /** Typed by the owner after reading the facts behind each verdict. No script sets it. */
  personReadAt: z.string().nullable(),
  outcome: z.enum(OUTCOMES), outcomeBasis: z.enum(['claims', 'catalog', 'families', 'probe', 'identity', 'default']), outcomeClaimIds: Ids,
  app: z.object({
    name: z.string(), site: z.string().nullable(), identity: z.enum(['library', 'typed_site', 'two_hints', 'unconfirmed']),
    officialSites: z.array(z.object({ site: z.string(), signals: z.array(z.string()) })),
    composio: z.object({ page: z.string(), auth: z.array(z.string()), managed: z.boolean(), guideUrl: z.string().nullable(), mcpTwin: z.string().nullable() }).nullable(),
    oauth: z.object({ authorizeUrl: z.string().nullable(), tokenUrl: z.string().nullable(), pkce: z.array(z.string()), registers: z.boolean() }),
    /** The provider's page where the app is made, as its own docs link to it. Null when no link is clear enough. */
    console: z.object({ url: z.string(), seenOn: z.string() }).nullable().default(null),
  }),
  claims: z.array(Claim), observations: z.array(Observation),
  draft: z.object({ routes: DraftRoutes, steps: DraftSteps.nullable() }).nullable(),
  computed: Computed.nullable(), coverage: Coverage,
  openQuestions: z.array(z.object({ question: z.enum(QUESTION_KEYS), seenOn: z.array(z.object({ url: z.string(), sentence: z.string() })) })),
  rejected: z.array(z.object({ statement: z.string(), reason: z.string(), url: z.string() })),
  /** Library guides only: what our reading left open, and advice still found online that the provider's pages contradict. */
  notes: z.object({ unconfirmed: z.array(z.object({ text: z.string(), claimIds: Ids })), outdated: z.array(z.object({ old: z.string(), now: z.string(), claimIds: Ids })) }).nullable().default(null),
})
export type Guide = z.infer<typeof Guide>

export const Picks = z.object({ picks: z.array(z.object({ n: z.number(), question: z.string() })) })
export const GapPlan = z.object({ queries: z.array(z.object({ text: z.string(), officialOnly: z.boolean() })), readIds: z.array(z.string()), stillOpen: z.array(z.object({ question: z.string(), why: z.string() })) })
export const Verdicts = z.object({ verdicts: z.array(z.object({ id: z.string(), fixed: z.string().nullable(), verdict: z.enum(['yes', 'narrowed', 'no']), accessHolds: z.boolean().nullable().default(null) })) })
