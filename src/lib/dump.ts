/**
 * Brain-dump parser: splits free text into items, files each as a task / idea /
 * note / worry, and pulls out things other parts of the app can use
 * (a weigh-in, a "free until" time, a gym plan, an energy level).
 */
export type Kind = 'tasks' | 'ideas' | 'notes' | 'worries';

export interface ParsedItem {
  kind: Kind;
  text: string;
}

export interface DumpResult {
  items: ParsedItem[];
  weighKg: number | null;
  until: number | null; // minutes since midnight
  gym: boolean;
  energy: number | null; // 1..5
}

const PREFIX: Record<string, Kind> = { task: 'tasks', todo: 'tasks', idea: 'ideas', note: 'notes', worry: 'worries' };

const WORRY = /\b(worr(y|ied|ying)|anxious|anxiety|nervous|scared|afraid|stress(ed|ing)?|overthink\w*|concerned|freaking out|panic\w*|dread\w*|insecure|can'?t stop thinking)\b/i;
// A bare "what if…" is a worry unless it reads as an idea ("what if we made…").
const WHAT_IF = /\bwhat if\b/i;
const IDEA = /\b(idea|what if (i|we) (made|make|built|build|did|do|started|start|tried|try|turned|had|got)|could (make|build|try|start|do|turn)|maybe (i|we) (could|should)|would be (cool|sick|dope|fire)|imagine|concept|brainstorm|app (that|where)|song about|beat (with|that)|collab)\b/i;
const TASK_LEAD = /^(i\s+)?(need to|have to|gotta|got to|must|should|remember to|don'?t forget to|to ?do:?)\s+/i;
const TASK_VERB = /^(call|ring|text|email|reply|message|buy|order|book|pay|pick up|grab|finish|start|clean|tidy|wash|do|send|submit|write|fix|make|cook|study|revise|record|mix|master|edit|go|get|post|print|cancel|sign|check|sort|organi[sz]e|plan|prep|return|drop off|meet|update|upload|practi[cs]e|move|learn)\b/i;
const TIMEY = /\b(by (tomorrow|tonight|monday|tuesday|wednesday|thursday|friday|saturday|sunday)|deadline|due|today|tonight|this week)\b/i;
const FEELING = /\b(i feel|i'?m feeling|feeling|i'?m so|i am so)\b/i;

const UNTIL = /\b(?:free\s+)?until\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/i;
const WEIGH = /\b(?:weigh(?:ed|ing)?(?: in)?|weight(?: is| was)?|i'?m at|scale says)\D{0,12}(\d{2,3}(?:\.\d)?)\s*kg\b/i;
const GYM = /\b(going to|gonna|heading to|hitting|hit) (the )?gym\b/i;

function parseUntil(text: string): number | null {
  const m = text.match(UNTIL);
  if (!m) return null;
  const hr = Number(m[1]);
  const mer = m[3]?.toLowerCase();
  const hour = mer === 'am' ? hr % 12 : mer === 'pm' ? (hr % 12) + 12 : hr >= 1 && hr <= 11 ? hr + 12 : hr % 24;
  return Math.min(23 * 60 + 59, hour * 60 + Number(m[2] ?? 0));
}

function parseEnergy(text: string): number | null {
  if (!FEELING.test(text) && !/\b(tired|exhausted|drained|wiped|knackered)\b/i.test(text)) return null;
  if (/\b(exhausted|drained|wiped|dead|knackered|burnt out|burned out)\b/i.test(text)) return 1;
  if (/\b(tired|sluggish|low energy|meh|flat)\b/i.test(text)) return 2;
  if (/\b(okay|ok|alright|fine)\b/i.test(text)) return 3;
  if (/\b(good|motivated|focused)\b/i.test(text)) return 4;
  if (/\b(charged|pumped|energi[sz]ed|amazing|unstoppable|locked in)\b/i.test(text)) return 5;
  return null;
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function classify(raw: string): ParsedItem {
  let text = raw.trim().replace(/\s+/g, ' ');
  const pre = text.match(/^(task|todo|idea|note|worry)\s*[:\-]\s*/i);
  if (pre) return { kind: PREFIX[pre[1].toLowerCase()], text: cap(text.slice(pre[0].length)) };

  if (WORRY.test(text)) return { kind: 'worries', text: cap(text) };
  if (IDEA.test(text)) return { kind: 'ideas', text: cap(text.replace(/^(idea|new idea)\s*[,:-]?\s*/i, '')) };
  if (WHAT_IF.test(text)) return { kind: 'worries', text: cap(text) };
  if (TASK_LEAD.test(text)) return { kind: 'tasks', text: cap(text.replace(TASK_LEAD, '')) };
  if (TASK_VERB.test(text) || TIMEY.test(text)) return { kind: 'tasks', text: cap(text) };
  // Short noun phrases ("laundry", "2 samples") read as to-dos.
  if (text.split(' ').length <= 4 && !FEELING.test(text) && !/\b(i|i'm|im|my|was|is)\b/i.test(text)) return { kind: 'tasks', text: cap(text) };
  text = cap(text);
  return { kind: 'notes', text };
}

/** Split into sentences; split comma lists only when every part is short. */
function chunks(input: string): string[] {
  const out: string[] = [];
  for (const sentence of input.split(/(?<=[.!?])\s+|[\n;]+/)) {
    const s = sentence.replace(/[.!?]+$/, '').trim();
    if (!s) continue;
    const parts = s.split(/\s*,\s*|\s+and then\s+|\s+then\s+/).map((p) => p.trim()).filter(Boolean);
    if (parts.length > 1 && parts.every((p) => p.split(' ').length <= 6)) out.push(...parts);
    else out.push(s);
  }
  return out;
}

export function parseDump(input: string): DumpResult {
  const weigh = input.match(WEIGH);
  const result: DumpResult = {
    items: [],
    weighKg: weigh ? Number(weigh[1]) : null,
    until: parseUntil(input),
    gym: GYM.test(input),
    energy: parseEnergy(input),
  };
  for (const c of chunks(input)) {
    // Pieces that were purely app signals don't become items.
    const stripped = c.replace(UNTIL, '').trim();
    if (!stripped) continue;
    if (WEIGH.test(c) && stripped.split(' ').length <= 6) continue;
    if (parseEnergy(c) !== null && stripped.split(' ').length <= 5) continue;
    result.items.push(classify(stripped));
  }
  return result;
}
