'use strict';
window.aiLab = ({ $, bench, esc, field, val, num, button, focusOn, result }) => {
  // Monthly fixed, per case, final quality, review share, review minutes, fallback share, p95.
  const paths = [
    ['Manual', 0, 3, 99, 5, 2, 0, 600],
    ['Traditional software', 2400, 0.08, 99.5, 3, 1, 5, 240],
    ['Rules', 400, 0.03, 98, 10, 1, 12, 300],
    ['Human with AI assistance', 150, 0.1, 99, 100, 3, 3, 450],
    ['Single model', 250, 0.04, 94, 15, 2, 8, 280],
    ['Retrieval + model (RAG)', 1200, 0.12, 99, 10, 2, 4, 180],
    ['Agent', 1800, 0.48, 98, 15, 2, 6, 700],
  ];
  const columns = [
    ['Fixed $/month'], ['Base $/case'], ['Final quality (%)', 100], ['Cases reviewed (%)', 100],
    ['Minutes per review'], ['Cases needing fallback (%)', 100], ['End-to-end p95 (seconds)'],
  ];
  const fmt = (n) => n.toLocaleString('en-US', { maximumFractionDigits: 4 });
  const money = (n) => n > 0 && n < 0.0001 ? '&lt;$0.0001' : '$' + fmt(n);
  const links = '<p class="sub">Save your notes before leaving. <a href="#pilot">Plan a pilot</a> · <a href="#cost">Cost tools</a> · <a href="#estimate">Detailed cost calculator</a></p>';
  const id = (i, j) => `econ-${i}-${j}`;
  const inputs = (i) => columns.map((_, j) => $(id(i, j)));
  const read = (key) => Number(val(key));

  function render(example) {
    const initial = (n) => example ? n : '';
    const editors = paths.map(([name, ...values], i) =>
      `<details id="path-${i}"><summary>${name}${i ? '' : ' · baseline'}</summary><div class="pair">${columns.map(([label, max], j) =>
        num(id(i, j), label, initial(values[j]), 0, max)).join('')}</div></details>`).join('');
    bench.innerHTML = `<form id="entry" autocomplete="off"><article>
      <div class="rowlab">${button('try', 'Load worked example')}${button('blank', 'Start blank')}</div>
      ${example ? '<p class="note">Illustrative only. A support team routes tickets. A case counts as accepted if it reaches the right queue. Replace these assumptions with measurements.</p>' : ''}
      ${field('outcome', 'What counts as an accepted outcome?', initial('Ticket routed to the right queue'), 0, 160)}
      <div class="pair">${num('cases', 'Cases per month', initial(2000), 1, 1e8, 1)}${num('loss', 'Loss per final error ($)', initial(20))}
      ${num('wage', 'Loaded review cost ($/hour)', initial(36))}${num('rescue', 'Extra cost per fallback ($)', initial(3))}</div>
      <h3>Minimum service requirements</h3><div class="pair">
      ${num('floor', 'Minimum final quality (%)', initial(98), 0, 100)}${num('limit', 'Maximum p95 latency (seconds)', initial(600))}
      ${num('cap', 'Maximum fallback share (%)', initial(15), 0, 100)}${num('sample', 'Pilot cases to audit', initial(200), 1, 1e8, 1)}</div>
      <h3>Compare the same work</h3>
      <p class="sub">Enter Manual and at least one alternative. Leave an entire alternative blank to skip it. Use 0 for costs that do not apply.</p>
      <p class="sub">Spread setup and maintenance across months. Base cost covers every attempt, including labour, calls and retries. Count review and fallback only as extra work. They can overlap. Use final quality and 95th-percentile time after both steps. Every remaining error incurs the loss above.</p>
      ${editors}<div class="rowlab"><button class="go" type="submit">Compare costs →</button></div>${links}
      </article></form><div id="report"></div>`;
    const entry = $('entry');
    function sync() {
      $('report').replaceChildren();
      $('outcome').setCustomValidity(val('outcome') ? '' : 'Define an accepted outcome.');
      const selected = paths.map((_, i) => !i || inputs(i).some((el) => el.value !== '' || el.validity.badInput));
      selected.forEach((active, i) => inputs(i).forEach((el) => { el.required = active; }));
      $(id(1, 0)).setCustomValidity(selected.slice(1).some(Boolean) ? '' : 'Fill in at least one alternative.');
      return selected;
    }
    sync();
    entry.oninput = sync;
    entry.addEventListener('invalid', (e) => {
      const panel = e.target.closest('details');
      if (panel) panel.open = true;
    }, true);
    entry.onsubmit = (e) => {
      e.preventDefault();
      const active = sync();
      if (!entry.reportValidity()) return;
      const rows = paths.flatMap(([name], i) => {
        if (!active[i]) return [];
        const [fixed, base, quality, review, minutes, fallback, time] = inputs(i).map((el) => el.valueAsNumber);
        return [{ name, ai: i >= 3, fixed, base, quality, review, minutes, fallback, time }];
      });
      compare(rows, example);
    };
    $('try').onclick = () => { render(true); $('entry').requestSubmit(); };
    $('blank').onclick = () => { render(false); $('path-0').open = true; focusOn($('entry')); };
  }

  function evaluate(rows, { cases, wage, rescue, loss, floor, limit, cap }) {
    return rows.map((r) => {
      const labour = r.review / 100 * r.minutes / 60 * wage;
      const backup = r.fallback / 100 * rescue;
      const risk = (100 - r.quality) / 100 * loss;
      const unit = r.base + labour + backup + risk;
      const total = r.fixed + cases * unit;
      const accepted = cases * r.quality / 100;
      const failures = [];
      if (!accepted || r.quality < floor) failures.push('quality');
      if (r.time > limit) failures.push('latency');
      if (r.fallback > cap) failures.push('fallback');
      return { ...r, labour, backup, risk, unit, total, accepted, failures,
        cost: accepted ? total / accepted : Infinity };
    }).sort((a, b) => a.cost - b.cost);
  }

  function crossing(a, b) {
    // Compare (fixed / volume + variable) / acceptance rate, not raw spend.
    if (!a.accepted || !b.accepted) return 'Undefined: zero accepted outcomes.';
    const fixed = a.fixed * b.quality - b.fixed * a.quality;
    const slope = a.unit * b.quality - b.unit * a.quality;
    const parallel = Math.abs(slope) <= 1e-12 * Math.max(a.unit * b.quality, b.unit * a.quality);
    if (parallel && !fixed) return 'Equal at every volume.';
    const lower = slope < 0 ? a.name : b.name;
    const higher = slope < 0 ? b.name : a.name;
    if (parallel || -fixed / slope <= 0) {
      return `${parallel ? (fixed < 0 ? a.name : b.name) : lower} costs less at every positive volume.`;
    }
    const point = -fixed / slope;
    if (point < 1) return `${lower} costs less from one case onward.`;
    return `Equal near ${fmt(point)} cases/month. ${higher} costs less below it, ${lower} above.`;
  }

  function compare(rows, example) {
    const config = Object.fromEntries(['cases', 'wage', 'rescue', 'loss', 'floor', 'limit', 'cap'].map((k) => [k, read(k)]));
    const { cases, wage, rescue, loss, floor, limit, cap } = config;
    const ranked = evaluate(rows, config);
    const eligible = (r) => !r.failures.length;
    const best = ranked.find(eligible);
    const control = ranked.find((r) => !r.ai && eligible(r));
    const title = !best ? 'No option passes the gates' : (best.ai ? 'Pilot: ' : 'No AI needed: ') + best.name;
    const recommendation = !best ? 'Do not launch. Fix the failed requirements and retest.' :
      `${money(best.cost)} per accepted outcome is the lowest eligible cost. ${best.ai && control ? `That saves ${money(control.cost - best.cost)} per acceptance against ${control.name}.` : best.ai ? 'No non-AI option passes. Establish a safe fallback before testing.' : 'No AI option beats it while meeting all requirements.'}`;
    const cards = ranked.map((r) => `<div class="well"><strong>${r.name}</strong>
      <p>${r.accepted ? money(r.cost) + ' per accepted outcome' : 'No accepted outcomes'} · ${money(r.total)}/month for ${fmt(r.accepted)} accepted.</p>
      <p>${r.failures.length ? 'Blocked: ' + r.failures.join(', ') : 'Pass'} · ${r.quality}% quality · ${r.time}s p95 · ${r.fallback}% fallback.</p>
      <p class="sub">${money(r.fixed)} fixed/month. Per case: ${money(r.base)} base + ${money(r.labour)} review (${r.review}% × ${r.minutes} min) + ${money(r.backup)} fallback + ${money(r.risk)} error loss.</p></div>`).join('');
    const scenarios = [
      ['Half volume', { cases: Math.ceil(cases / 2) }], ['Double volume', { cases: cases * 2 }],
      ['Double error loss', { loss: loss * 2 }], ['Review wage +50%', { wage: wage * 1.5 }],
      ['Double fallback cost', { rescue: rescue * 2 }],
      ['AI quality down 2 percentage points', {}, rows.map((r) => r.ai ? { ...r, quality: Math.max(0, r.quality - 2) } : r)],
    ];
    const sensitivity = scenarios.map(([label, change, alternatives = rows]) => {
      const winner = evaluate(alternatives, { ...config, ...change }).find(eligible);
      return `<li>${label}: ${winner ? `${winner.name} at ${money(winner.cost)} per accepted outcome` : 'none pass'}.</li>`;
    }).join('');
    const pairs = ranked.flatMap((a, i) => ranked.slice(i + 1).map((b) =>
      `<li><strong>${a.name} vs ${b.name}</strong>: ${crossing(a, b)}</li>`)).join('');
    result(title, `<p>${example ? '<strong>Illustrative starting values. Verify before use.</strong> ' : ''}${recommendation}</p>
      <p>Acceptance test: ${esc(val('outcome'))}. ${fmt(cases)} cases/month. Review ${money(wage)}/hour, fallback ${money(rescue)} each, loss ${money(loss)} per final error.</p>
      <h3>Pilot stop rule</h3><p>Keep the current safe process in control. Stop immediately for any unsafe action. Audit the same ${fmt(read('sample'))} representative cases for each option. Stop if quality falls below ${floor}%, p95 exceeds ${limit}s, fallback exceeds ${cap}% or nothing is accepted. ${control ? `Reject a replacement unless its measured cost per acceptance at planned volume beats ${control.name} (estimated ${money(control.cost)}).` : 'Do not deploy without an approved control and cost ceiling.'}</p>
      <h3>Cost per accepted outcome</h3><p>Divide fixed cost plus volume × all per-case costs by volume × final quality as a fraction. Figures are rounded. A failed gate overrides price.</p>
      <div class="pair">${cards}</div><h3>Sensitivity</h3><p>Change one assumption at a time, starting from the original inputs. Reapply all gates.</p><ul>${sensitivity}</ul>
      <h3>Pairwise break-even</h3><p>Cost per accepted outcome only. These crossings assume constant rates and capacity. They cannot clear a failed gate.</p><ul>${pairs}</ul>${links}`, best?.ai ? 'agents' : '');
  }
  render(true);
};
