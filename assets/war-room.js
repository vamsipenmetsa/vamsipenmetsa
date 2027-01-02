'use strict';

window.warRoom = ({ $, bench, esc, button, pick, ix, txt, link, focusOn, result }) => {
  const drills = [
    {
      name: 'Kubernetes · search', guide: 'kube',
      page: 'Search returns 503s during a rollout. The cluster still has spare CPU.',
      logs: 'Events: readiness HTTP 404 on /readyz. New pods are Running, not Ready. No OOM kills.',
      changes: 'Revision 42 changed the readiness path from /ready to /readyz. The image digest did not change.',
      deps: 'Only revision 41 appears in the ready EndpointSlice addresses. Direct checks on 42: /ready 200, /readyz 404. Index reads take 18 ms.',
      base: 650, extra: 0, relief: 170,
      scale: 'New replicas inherit the broken probe. More pods consume requests for CPU and memory without adding endpoints.',
      rollback: 'Revision 41 restored the working probe. Ready endpoints returned, but the rest of the release was reverted too.',
      undoWorks: true, repair: 'Patch the readiness path',
      effect: 'Changed the pod template to probe /ready. The new ReplicaSet passed readiness without reverting unrelated settings.',
      check: 'All desired replicas are ready. A request through the Service reaches a new pod.',
      cause: 'The Deployment allowed some old pods to drain before their replacements were ready. The new path returned 404, so the Service sent all traffic to the remaining old pods.',
      prevent: 'Platform: probe the rendered path against the release image in CI. Hold the next rollout at one canary until it serves traffic. Alert on ready endpoints, not just running pods.'
    },
    {
      name: 'Azure · fulfilment', guide: '',
      page: 'Shipment quotes time out in one App Service plan. The carrier reports normal availability.',
      logs: 'Outbound connect timeout before TLS. Existing keep-alive sessions complete. App Service diagnostics show exhausted SNAT ports on busy workers.',
      changes: 'Release 18 creates a fresh HTTP handler for every quote. The previous release shared a connection pool per carrier.',
      deps: 'Carrier latency from another plan is 90 ms. This plan opens thousands of short connections to the same public IP and port. DNS succeeds.',
      base: 620, extra: 210, relief: 100,
      scale: 'Two more workers spread outbound connections over more port allocations. The extra workers cost money and still churn connections.',
      rollback: 'Release 17 reuses pooled connections. New connections dropped as ports became available. The new quote format was also reverted.',
      undoWorks: true, repair: 'Enable the pooled client flag',
      effect: 'The shared handler now reuses connections. Connection churn fell without losing the new format. Monitor pool wait time.',
      check: 'Fresh quotes succeed from each worker. SNAT usage is below the warning threshold and connection reuse is rising.',
      cause: 'Per-request handlers repeatedly opened TCP connections to one destination. Closed connections held outbound SNAT mappings long enough to exhaust available ports on busy workers.',
      prevent: 'Application team: load-test sustained calls to a single destination. Track new connections per quote and pool waits alongside App Service SNAT diagnostics.'
    },
    {
      name: 'Terraform drift · orders', guide: 'terraform',
      page: 'Order writes fail intermittently. All application instances run the same build.',
      logs: 'SQL connect timeout from subnet B only. Identical queries from subnet A finish in 12 ms. No login failures.',
      changes: 'Azure Activity Log: portal edit to the database NSG. A refreshed Terraform plan shows one in-place change: restore subnet B to the SQL allow rule. No replacements.',
      deps: 'Effective rules deny B → database TCP 1433 via a lower-priority deny rule. Subnet A matches the explicit allow. The database has spare sessions.',
      base: 540, extra: 0, relief: 140,
      scale: 'New workers use the same subnet mix. More compute cannot change the effective network rules.',
      rollback: 'The previous application build still times out from B. Reverting code did not touch the network rule.',
      undoWorks: false, repair: 'Apply the reviewed NSG plan',
      effect: 'Restored only the declared SQL source prefixes under the state lock. A fresh plan is empty. B can open new connections again.',
      check: 'New SQL sessions and synthetic writes succeed from A and B. The refreshed plan remains empty.',
      cause: 'A portal edit removed subnet B from the higher-priority SQL allow rule. New B connections hit the deny rule. Terraform configuration still described both subnets.',
      prevent: 'Infrastructure team: restrict portal edits, record emergency exceptions and schedule read-only drift checks. Test new connections from every worker subnet after a rule change.'
    },
    {
      name: 'Distributed systems · checkout', guide: '',
      page: 'Customers see payment timeouts. Support has receipts for some orders still marked pending.',
      logs: 'Trace c19: checkout deadline 800 ms; authorisation committed at 940 ms. Three attempts share one payment key. The order consumer is behind.',
      changes: 'A remote policy enabled retries at the gateway and the payment client. Application rollback does not change this policy.',
      deps: 'Payment calls per order climbed from one to four. The provider returns 429s. The ledger deduplicates by payment key; the webhook queue is growing.',
      base: 560, extra: -90, relief: 230,
      scale: 'More workers increased concurrent retries. Provider throttling rose and useful throughput fell.',
      rollback: 'Rolled back checkout code, but both retry policies are still live. A timeout is not proof that payment failed.',
      undoWorks: false, repair: 'Set one retry budget and reconcile',
      effect: 'Disabled gateway retries. The client now retries only within the deadline using the same key and jitter. Reconciled pending keys against the ledger instead of replaying charges.',
      check: 'A synthetic order has one authorisation and one confirmation. No unmatched keys remain and webhook lag is back to baseline.',
      cause: 'Nested retries amplified a provider slowdown. Some authorisations finished after checkout gave up. Extra calls hit the rate limit and delayed order confirmation.',
      prevent: 'Payments team: assign one retry owner, propagate deadlines and alarm on attempts per order. Test a lost response after commit and assert one charge and eventual confirmation.'
    }
  ];
  const limit = 12;
  const probes = { logs: 'Inspect logs', changes: 'Recent changes', deps: 'Trace dependencies' };
  const count = n => n.toLocaleString('en-US');
  let drill, state;

  function choose(index = 0) {
    bench.innerHTML = `<article id="entry"><h2>Production War Room</h2>
      <p>Four fictional incidents. You have ${limit} simulated minutes before handover. Each decision costs one minute. Reading takes no time.</p>
      ${pick('wr-case', 'Choose an incident', drills.map(d => d.name))}
      <p id="wr-page" class="sub"></p><div class="rowlab"><button type="button" class="go" id="wr-start">Start incident</button></div></article><div id="report"></div>`;
    const select = $('wr-case');
    select.selectedIndex = index;
    const preview = () => { $('wr-page').textContent = drills[ix('wr-case')].page; };
    preview();
    select.addEventListener('change', preview);
    $('wr-start').addEventListener('click', () => {
      drill = drills[ix('wr-case')];
      state = { minute: 0, errors: 0, green: 0, history: [], seen: new Set(), updates: [],
        scaled: false, rolled: false, limited: false, fixed: false, verified: false };
      render();
    });
  }

  // One sample represents a full minute. Capacity is sustainable end-to-end throughput,
  // not a replica count. Count failed external attempts, not internal retries.
  function sample() {
    const s = state;
    const traffic = 960 + Math.min(s.minute, 6) * 20 + [0, 20, -10][s.minute % 3];
    const capacity = s.fixed ? 1450 + (s.scaled ? 100 : 0) :
      drill.base + (s.scaled ? drill.extra : 0) + (s.limited ? drill.relief : 0);
    const overload = Math.max(0, traffic - capacity);
    const lost = Math.round(60 * (overload + Math.min(capacity, traffic) * 0.001));
    const failure = 100 * lost / (traffic * 60);
    const latency = Math.round(110 + 160 * traffic / capacity + 4 * overload);
    return { traffic, capacity, lost, failure, latency, healthy: failure < 1 && latency < 400 };
  }

  function summary(m) {
    return `${m.traffic} req/s · ${m.latency} ms p95 · ${m.failure.toFixed(2)}% failed · capacity ${m.capacity} req/s`;
  }

  function actions() {
    const s = state;
    const available = {};
    for (const [key, label] of Object.entries(probes)) {
      if (!s.seen.has(key)) available[key] = [label, () => {
        s.seen.add(key);
        return `At alert time: ${drill[key]}`;
      }];
    }
    if (!s.fixed) {
      if (!s.scaled) available.scale = ['Scale out', () => { s.scaled = true; return drill.scale; }];
      if (!s.rolled) available.undo = ['Roll back application', () => {
        s.rolled = true;
        s.fixed = drill.undoWorks;
        return drill.rollback;
      }];
      if (!s.limited) available.limit = ['Stabilise: pause background work', () => {
        s.limited = true;
        return 'Paused non-urgent jobs sharing the bottleneck. More capacity is available for live requests, but queued work is ageing.';
      }];
      if (s.seen.has('changes') && s.seen.has('deps')) available.fix = [drill.repair, () => {
        s.fixed = true;
        return drill.effect;
      }];
    } else if (s.limited) available.resume = ['Resume background work', () => {
      s.limited = false;
      return 'Restored normal load with a bounded queue drain. Check two full minutes before closing.';
    }];
    available.update = ['Send status update', () => {
      s.updates.push(s.minute);
      const m = sample();
      return `Support and incident channel: ${m.failure.toFixed(2)}% of requests failing. ${m.healthy ? 'Monitoring recovery; verification pending.' : 'Investigating customer impact.'} Next update by T+${s.minute + 4} or at closure.`;
    }];
    available.wait = ['Observe one minute', () => 'Held configuration steady to measure another window.'];
    available.verify = ['Verify recovery', () => {
      if (!sample().healthy) return 'Failed: customer traffic still breaches the recovery thresholds.';
      if (s.limited) return 'Inconclusive: background work is still paused. Restore normal load first.';
      if (!s.green) return 'First healthy window only. Verify again after another minute at normal load.';
      s.verified = true;
      return drill.check;
    }];
    return available;
  }

  function step(key, [label, apply]) {
    const s = state;
    s.minute++;
    const detail = apply();
    const m = sample();
    s.errors += m.lost;
    s.green = m.healthy && !s.limited ? s.green + 1 : 0;
    s.history.push({ key, label, detail, m, minute: s.minute });
    if (s.verified || s.minute === limit) finish();
    else render();
  }

  function timeline() {
    return `<ol>${state.history.map(e => `<li><strong>T+${e.minute} · ${esc(e.label)}</strong> — ${esc(e.detail)}<br>${summary(e.m)} · ${count(e.m.lost)} errors</li>`).join('')}</ol>`;
  }

  function render() {
    const s = state, m = sample(), last = s.history.at(-1);
    const choices = actions();
    const due = s.updates.length ? s.updates.at(-1) + 4 : 3;
    const group = keys => `<div class="rowlab">${keys.filter(k => choices[k]).map(k => button(`wr-${k}`, esc(choices[k][0]))).join('')}</div>`;
    $('entry').innerHTML = `<h2 id="wr-title">${esc(drill.name)} · T+${s.minute}/${limit} min</h2>
      <p>${esc(drill.page)}</p>
      <div class="well"><div class="pair"><strong>${m.traffic} req/s incoming</strong><strong>${m.capacity} req/s capacity</strong>
      <strong>${m.latency} ms p95</strong><strong>${m.failure.toFixed(2)}% failed</strong></div>
      <p>${count(s.errors)} cumulative errors since page · ${Math.min(s.green, 2)}/2 healthy minutes${s.limited ? ' · Background work paused' : ''}</p></div>
      ${last ? `<blockquote><strong>${esc(last.label)}</strong> · ${esc(last.detail)}</blockquote>` : ''}
      <p class="note">${due <= s.minute ? 'Update overdue' : `Update due by T+${due}`}. Close with Verify after two consecutive minutes below 1% failures and 400 ms p95 at normal load. The verification minute counts.</p>
      ${s.seen.size < 3 ? `<h3>Investigate the alert</h3>${group(Object.keys(probes))}` : ''}
      ${!s.fixed || s.limited ? `<h3>Change production</h3>${group(['limit', 'scale', 'undo', 'fix', 'resume'])}
      ${!s.fixed && !choices.fix ? '<p class="sub">Review changes and trace dependencies to identify a targeted repair.</p>' : ''}` : ''}
      <h3>Coordinate and check</h3>${group(['update', 'wait', 'verify'])}
      ${last ? `<details><summary>Decision log and evidence (${s.minute})</summary>${timeline()}</details>` : ''}`;
    for (const [key, action] of Object.entries(choices)) {
      $(`wr-${key}`).addEventListener('click', () => step(key, action), { once: true });
    }
    focusOn($('wr-title'));
  }

  function finish() {
    const s = state;
    const first = s.history.find(e => ['scale', 'undo', 'limit', 'fix'].includes(e.key));
    const missed = Object.entries(probes).filter(([key]) => !s.history.some(e =>
      e.key === key && (!first || e.minute < first.minute)));
    const shifts = s.history.filter(e => ['scale', 'undo', 'limit', 'fix', 'resume'].includes(e.key));
    const late = [...s.updates, s.minute].some((minute, i) => minute > (i ? s.updates[i - 1] + 4 : 3));
    const outcome = s.verified ? 'Recovery verified' : s.fixed ? 'Handover: recovery unverified' : 'Handover: incident active';
    $('entry').hidden = true;
    $('entry').replaceChildren();
    result(`${outcome} · ${drill.name}`, `<p>Fictional exercise · ${s.minute} minutes · ${count(s.errors)} failed requests, not unique customers.</p>
      <p>${esc(drill.page)}</p><p>At handoff: ${summary(sample())}. ${s.verified ? esc(drill.check) : s.fixed ? 'Resume any paused work and verify under normal load.' : esc(drill.repair) + ', then verify under normal load.'}</p>
      <h3>Root cause</h3><p>${esc(drill.cause)}</p>
      <h3>Trade-offs</h3>${shifts.length ? shifts.map(e => `<p><strong>${esc(e.label)}:</strong> ${esc(e.detail)}</p>`).join('') : '<p>No production change. You avoided change risk but left the fault in place.</p>'}
      <p>${s.scaled ? 'Review the extra workers before returning to baseline. ' : ''}${s.limited ? 'Background jobs are still paused. ' : ''}${s.updates.length ? `Status updates: ${s.updates.map(t => `T+${t}`).join(', ')}. ${late ? 'At least one deadline slipped.' : 'All deadlines met.'}` : 'No status update sent. Support lacked a confirmed impact estimate.'}</p>
      <h3>Signals missed before ${first ? 'the first change' : 'handover'}</h3>
      ${missed.length ? `<ul>${missed.map(([key, label]) => `<li>${label}: ${esc(drill[key])}</li>`).join('')}</ul>` : '<p>You checked logs, change history and dependencies before acting.</p>'}
      <h3>Prevention</h3><p>${esc(drill.prevent)}</p><h3>Timeline</h3>${timeline()}`, drill.guide,
      `<div class="rowlab">${button('wr-again', 'Run another drill')}</div>`);
    $('revise').hidden = true;
    $('wr-again').addEventListener('click', () => { choose(drills.indexOf(drill)); focusOn($('entry')); });
  }
  choose();
};
