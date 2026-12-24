// Collects commit statistics for the token's owner through the GitHub GraphQL API.
// Workflow logs are public: never print repository names here.
const TOKEN = process.env.GH_TOKEN;
if (!TOKEN) throw new Error('GH_TOKEN is not set');

async function gql(query, variables = {}) {
  for (let attempt = 1; ; attempt++) {
    let problem;
    try {
      const res = await fetch('https://api.github.com/graphql', {
        method: 'POST',
        headers: { authorization: `bearer ${TOKEN}`, 'content-type': 'application/json', 'user-agent': 'profile-card' },
        body: JSON.stringify({ query, variables }),
        signal: AbortSignal.timeout(60_000),
      });
      const json = res.ok ? await res.json() : null;
      if (json?.data && !json.errors) return json.data;
      problem = json?.errors?.map((e) => e.type ?? 'error').join(', ') ?? `HTTP ${res.status}`;
    } catch (e) {
      problem = e.name;
    }
    if (/FORBIDDEN|HTTP 401/.test(problem)) throw new Error(`GitHub refused the token (${problem}). It must be valid and have "Contents: Read-only" on all repositories.`);
    // A partial answer would silently shrink the numbers, so give up instead.
    if (attempt === 5) throw new Error(`GitHub GraphQL failed: ${problem}`);
    await new Promise((r) => setTimeout(r, attempt * 3000));
  }
}

async function pool(items, size, fn) {
  const queue = [...items], out = [];
  await Promise.all(Array.from({ length: size }, async () => {
    while (queue.length) out.push(await fn(queue.shift()));
  }));
  return out;
}

// "Claude Opus 5.5 <mail>" -> "Claude Opus 5.5". Names without a version (codex, Copilot) say nothing
// about the model, so they are skipped.
function exactModel(trailer) {
  const name = trailer.replace(/<.*/, '').replace(/\(.*?\)/g, '').trim();
  return /^(claude|gemini|gpt|deepseek|grok|qwen|kimi|glm)\b.*\d/i.test(name) ? name : null;
}

export async function collect(timeZone) {
  const { viewer: me } = await gql('{viewer{id login createdAt}}');

  const repos = [];
  for (let after = null; ;) {
    const { viewer } = await gql(`query($after:String){viewer{repositories(first:50,after:$after,ownerAffiliations:[OWNER,ORGANIZATION_MEMBER,COLLABORATOR]){pageInfo{hasNextPage endCursor}nodes{owner{login}name languages(first:20,orderBy:{field:SIZE,direction:DESC}){edges{size node{name}}}}}}}`, { after });
    repos.push(...viewer.repositories.nodes);
    if (!viewer.repositories.pageInfo.hasNextPage) break;
    after = viewer.repositories.pageInfo.endCursor;
  }

  const commits = new Map();
  await pool(repos, 6, async (repo) => {
    for (let after = null; ;) {
      const { repository } = await gql(`query($o:String!,$n:String!,$id:ID!,$after:String){repository(owner:$o,name:$n){defaultBranchRef{target{...on Commit{history(first:100,after:$after,author:{id:$id}){pageInfo{hasNextPage endCursor}nodes{oid message authoredDate}}}}}}}`, { o: repo.owner.login, n: repo.name, id: me.id, after });
      const history = repository.defaultBranchRef?.target?.history;
      if (!history) return;
      for (const c of history.nodes) if (!commits.has(c.oid)) commits.set(c.oid, { ...c, repo });
      if (!history.pageInfo.hasNextPage) return;
      after = history.pageInfo.endCursor;
    }
  });

  const since = +me.createdAt.slice(0, 4), now = new Date(), today = now.toLocaleDateString('en-CA', { timeZone });
  const years = Array.from({ length: now.getUTCFullYear() - since + 1 }, (_, i) => since + i);
  const calendars = await pool(years, 4, (y) => gql(`query($f:DateTime!,$t:DateTime!){viewer{contributionsCollection(from:$f,to:$t){contributionCalendar{weeks{contributionDays{date contributionCount}}}}}}`, { f: `${y}-01-01T00:00:00Z`, t: `${y}-12-31T23:59:59Z` }));
  const days = calendars
    .flatMap((c) => c.viewer.contributionsCollection.contributionCalendar.weeks.flatMap((w) => w.contributionDays))
    .filter((d) => d.date <= today)
    .sort((a, b) => a.date.localeCompare(b.date));

  const models = {}, langs = {}, months = {}, hours = Array(24).fill(0), weekdays = Array(7).fill(0);
  const names = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const local = new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', weekday: 'short', hourCycle: 'h23' });
  for (const c of commits.values()) {
    const part = Object.fromEntries(local.formatToParts(new Date(c.authoredDate)).map((p) => [p.type, p.value]));
    hours[+part.hour]++;
    weekdays[names.indexOf(part.weekday)]++;
    const month = c.authoredDate.slice(0, 7);
    months[month] = (months[month] ?? 0) + 1;
    for (const m of new Set([...c.message.matchAll(/^\s*co-authored-by:\s*(.+)$/gim)].map((x) => exactModel(x[1])).filter(Boolean)))
      models[m] = (models[m] ?? 0) + 1;
    // Each commit counts once, split by its repository's language mix. Raw byte counts would let vendored code win.
    const edges = c.repo.languages.edges, total = edges.reduce((a, e) => a + e.size, 0);
    for (const e of edges) langs[e.node.name] = (langs[e.node.name] ?? 0) + e.size / total;
  }

  let run = 0, best = 0, current = 0;
  for (const d of days) best = Math.max(best, (run = d.contributionCount ? run + 1 : 0));
  let i = days.length - 1;
  if (!days[i].contributionCount) i--; // today may simply not have a commit yet
  for (; days[i]?.contributionCount; i--) current++;

  const ranked = (o) => Object.entries(o).sort((a, b) => b[1] - a[1]);
  const langTotal = Object.values(langs).reduce((a, v) => a + v, 0), lastYear = days.slice(-365);
  return {
    since, commits: commits.size, repos: repos.length, models, months, hours, weekdays, best, current,
    langs: ranked(langs).map(([name, v]) => ({ name, pct: (v / langTotal) * 100 })),
    bestDay: Math.max(...days.map((d) => d.contributionCount)),
    year: lastYear.reduce((a, d) => a + d.contributionCount, 0),
    active: lastYear.filter((d) => d.contributionCount).length,
    days: days.slice(-371),
  };
}
