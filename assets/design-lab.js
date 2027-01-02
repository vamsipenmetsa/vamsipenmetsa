'use strict';

window.designLab = ({ $, bench, esc, field, pick, ix, txt, num, val, button, link, focusOn, result }) => {
  const scenario = `<p>Four banks use Alder, a fictional service that calculates collateral from positions and market prices. At close, 120 jobs arrive each minute. Keep each bank’s records separate and reproduce any published result for 30 days. You have $4,000 a month.</p>`;
  const change = `<h3>The contract changed</h3><ol>
    <li>Residency: process and keep client data in the EU, including requests, backups and logs.</li>
    <li>Finance cut the monthly budget by 30%, from $4,000 to $2,800.</li>
    <li>The market price feed stops for 15 minutes at close. Accept every job without relying on clients to retry. Clear the backlog within 30 minutes of restoration. Never substitute stale prices.</li></ol>`;
  const assumptions = `<p><strong>Model assumptions:</strong> Add the selected monthly USD costs for all four banks. These are fictional estimates, not quotes. They exclude staff and transfer fees. Capacity is steady throughput with a healthy price feed. No other component limits it. Recovery times cover a separate infrastructure failure, not the feed.</p>`;
  const drill = `<p>Assume an empty queue with room for all arrivals. Workers pause until historical prices return. At 120 jobs/min for 15 minutes, 1,800 jobs arrive. Round drain time up: 1,800 divided by capacity left after serving 120 new jobs/min. Ignore warm-up and retry overhead. Assume EU processing unless a selected service routes or copies data elsewhere.</p>`;
  // Each option supplies its monthly cost and the consequence shown beside the control.
  const choices = {
    compute: ['Compute',
      ['Fixed pool', 700, '150 jobs/min. Predictable spend, little spare capacity.'],
      ['Elastic workers', 1100, '240 jobs/min. More headroom, but scaling takes time.'],
      ['Reserved cluster', 1600, '360 jobs/min. Fast catch-up; idle workers still cost money.']],
    delivery: ['Request handling',
      ['Synchronous API', 50, 'Immediate answers, but callers must retry failures.'],
      ['Durable queue', 200, 'Return a job ID. Clients must check completion; deliveries can repeat.']],
    store: ['Result storage',
      ['EU SQL ledger', 350, 'Atomic result writes. Monitor contention at close.'],
      ['Global replica', 480, 'Faster overseas reads. A US copy can lag the EU ledger.']],
    route: ['Networking',
      ['Global gateway', 80, 'Easy onboarding. Requests may terminate outside the EU.'],
      ['EU private links', 240, 'Regional ingress. Each bank must provision connectivity.']],
    tenant: ['Tenant isolation',
      ['Row policies', 100, 'One shared ledger. A policy error can expose another bank’s rows.'],
      ['Database per bank', 500, 'Smaller blast radius. Run and verify four migrations.']],
    logs: ['Observability',
      ['EU metrics', 60, 'Low overhead. Aggregate counts hide individual stalled jobs.'],
      ['US trace service', 130, 'Search by job. Client identifiers leave the EU.'],
      ['EU job traces', 200, 'Track latency per bank. Redact payloads and limit retention.']],
    recovery: ['Infrastructure recovery',
      ['EU hourly backups', 120, 'Assume 90 minutes to restore and up to 60 minutes of lost writes.'],
      ['EU warm standby', 480, 'Assume 10 minutes to switch and up to 1 minute of lost writes. Rehearse failover.']],
    replay: ['Replay and publication',
      ['Keep outputs only', 40, 'Cheap audit lookup. Cannot reconstruct inputs or suppress duplicates.'],
      ['Versioned journal', 260, 'Keep inputs, prices and model versions for 30 days. Publish once per bank and job ID via a unique ledger key.']]
  };
  const ids = Object.keys(choices);
  const money = (n) => '$' + n.toLocaleString('en-US');
  const list = (items) => `<ul>${items.map((s) => `<li>${s}</li>`).join('')}</ul>`;
  const option = (d, id) => choices[id][1 + d[id]];
  const describe = ([name, price]) => `${name} · ${money(price)}`;
  const read = () => Object.fromEntries(ids.map((id) => [id, ix(id)]));
  let first;

  function assess(d, revised) {
    const cost = ids.reduce((sum, id) => sum + option(d, id)[1], 0);
    const remaining = (revised ? 2800 : 4000) - cost;
    const rate = [150, 240, 360][d.compute];
    const minutes = Math.ceil(1800 / (rate - 120));
    const gaps = [];
    if (remaining < 0) gaps.push(`Cut ${money(-remaining)} per month or agree a higher cap.`);
    if (!d.replay) gaps.push('Outputs alone cannot prove which inputs produced a result. Repeated delivery can publish twice.');
    let summary = `${money(cost)}/month · ${money(Math.abs(remaining))} ${remaining < 0 ? 'over budget' : 'left'} · ${rate} jobs/min.`;
    if (revised) {
      const paths = [d.store && 'US replica', !d.route && 'global gateway', d.logs === 1 && 'US traces'].filter(Boolean);
      if (paths.length) gaps.push(`EU boundary not assured: ${paths.join(', ')}.`);
      summary += paths.length ? ' Residency at risk.' : ' EU-only paths assumed.';
      if (!d.delivery) {
        summary += ' 1,800 requests fail during the outage.';
        gaps.push('No durable intake. The banks must resubmit missed jobs.');
      } else {
        summary += ` 1,800 queued jobs drain in ${minutes} min at ${rate - 120} spare jobs/min.`;
        if (minutes > 30) gaps.push(`Catch-up misses the deadline by ${minutes - 30} minutes.`);
      }
    }
    return { summary, gaps };
  }

  function preview() {
    const d = read();
    ids.forEach((id) => { $(id + 'Hint').textContent = option(d, id)[2]; });
    const { summary, gaps } = assess(d, !!first);
    $('estimate').innerHTML = `<strong>${summary}</strong>${gaps.length ? list(gaps) : '<p>No modelled gaps. Validate the assumptions before launch.</p>'}`;
  }

  function record(d) {
    const after = assess(d, true);
    const decisions = ids.map((id) => {
      const selected = option(d, id);
      const before = first[id] === d[id] ? 'Kept ' : `${describe(option(first, id))} → `;
      return `<strong>${choices[id][0]}:</strong> ${before}${describe(selected)}. ${selected[2]}`;
    });
    const tests = [
      d.tenant ? 'Try a bank A job with bank B’s database credentials. Verify access is denied.' : 'Test cross-bank reads and writes under every application role.',
      d.logs ? 'Check that traces contain no position data and alert on stuck jobs.' : 'Inject one stalled job and verify operators can identify its bank and job ID.',
      d.recovery ? 'Fail over during publication and reconcile missing writes.' : 'Restore an hourly backup and reconcile jobs accepted since the snapshot.',
      d.replay ? 'Replay one job twice with the original price and model. Compare amounts and verify a single publication.' : 'Define an evidence retention plan before accepting audit requests.'
    ];
    result('Architecture decision record · Alder collateral service', `
      <p><strong>Proposed · ${after.gaps.length ? 'requirements still open' : 'pending verification'}</strong></p>
      ${scenario}<h3>Before the change</h3><p>${assess(first, false).summary}</p>
      <p>Original rationale: ${esc(first.why)}</p><p>Rejected: ${esc(first.rejected)}</p>
      ${change}<h3>Original design under the new contract</h3><p>${assess(first, true).summary}</p>
      <h3>After review</h3><p>${after.summary}</p><p>Decision rationale: ${esc(val('why'))}</p>
      <p>Alternative rejected: ${esc(val('rejected'))}</p>
      <h3>Before → after · monthly costs</h3>${list(decisions)}
      <h3>Unresolved risks and checks</h3>${list([...after.gaps, ...tests])}
      ${assumptions}${drill}`, 'cloud');
  }

  function render() {
    const controls = ids.map((id) => {
      const [label, ...options] = choices[id];
      return `<div>${pick(id, label, options.map(describe))}<p class="sub" id="${id}Hint"></p></div>`;
    }).join('');
    bench.innerHTML = `<form id="entry" autocomplete="off"><article>
      <h2>Architecture Decision Lab · ${first ? '2 of 2: Review your design' : '1 of 2: Design for market close'}</h2>
      ${scenario}${first ? `${change}<div class="note"><strong>First design under the new contract</strong><p>${assess(first, true).summary}</p><p>Your reasoning: ${esc(first.why)}</p></div><p>Keep or revise your choices. Explain what changed, even if you keep the design.</p>` : '<p>Start with the suggested design or change it. Record your decision to continue.</p>'}
      <details><summary>Cost and capacity assumptions</summary>${assumptions}${first ? drill : ''}</details>
      <div class="pair">${controls}</div>
      <h3>Live estimate</h3><div class="well" id="estimate" role="status" aria-atomic="true"></div>
      ${field('why', first ? 'Why keep or change this design under the new constraints?' : 'Why does this design fit market close?', '', 3)}
      ${field('rejected', 'Which alternative did you reject, and why?', '', 2)}
      <div class="rowlab"><button type="submit" class="go">${first ? 'Build decision record' : 'Commit first decision'} →</button></div>
      </article></form><div id="report"></div>`;
    ids.forEach((id) => {
      $(id).setAttribute('aria-describedby', id + 'Hint');
      if (first) $(id).selectedIndex = first[id];
    });
    preview();
    $('entry').addEventListener('input', (event) => {
      $('report').replaceChildren();
      event.target.setCustomValidity('');
      if (event.target.tagName === 'SELECT') preview();
    });
    $('entry').addEventListener('submit', (event) => {
      event.preventDefault();
      for (const id of ['why', 'rejected']) {
        if (!val(id)) {
          $(id).setCustomValidity('Enter a reason, not just spaces.');
          $(id).reportValidity();
          return;
        }
      }
      if (first) return record(read());
      first = { ...read(), why: val('why'), rejected: val('rejected') };
      render();
      focusOn($('entry'));
    });
  }
  render();
};
