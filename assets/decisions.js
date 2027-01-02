'use strict';
(() => {
  const labels = {
    checklist: [
      'What could stop your launch?',
      'Prioritise missing evidence before release.',
      'Readiness check',
    ],
    estimate: [
      'What does your AI workflow cost?',
      'Include actual token rates, review and rework.',
      'Detailed estimate',
    ],
    resume: [
      'What can you defend in an interview?',
      'Match a real requirement to one claim. Then rehearse the follow-ups.',
      'The Interviewer’s Desk',
    ],
    switch: [
      'What should I learn next?',
      'Build a sequence from the gap you name, your target role and your weekly time.',
      'Career Transition Architect',
    ],
    practice: [
      'Would your answer hold up?',
      'Start with one claim. Rehearse the questions that follow.',
      'The Interviewer’s Desk',
    ],
    move: [
      'Is this move worth pursuing?',
      'Check the employer, compare take-home pay with costs and prepare the questions to ask.',
      'UK & Netherlands',
    ],
    review: [
      'Would your design survive a new constraint?',
      'Defend your first decision, then revise it as requirements change.',
      'Architecture Decision Lab',
    ],
    incident: [
      'Can you restore service?',
      'Separate the first alert from the cause. Your choices change the outcome.',
      'Production War Room',
    ],
    plan: [
      'Would you approve this plan?',
      'Review a fictional Terraform change. Decide before you see the explanation.',
      'Plan review',
    ],
    economics: [
      'Is an agent worth the cost?',
      'Compare seven ways to do the same work. Include the cost of mistakes.',
      'AI Engineering Economics Lab',
    ],
    pilot: [
      'Should we automate this task?',
      'Choose a pilot, define the quality check and decide when to stop.',
      'Pilot brief',
    ],
  };

  const $ = (id) => document.getElementById(id),
    bench = $('bench'),
    esc = (s) =>
      String(s ?? '')
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;'),
    val = (id) => $(id).value.trim();
  const field = (id, l, v = '', n = 0, limit = 400) =>
    `<label>${esc(l)}${n ? `<textarea id="${id}" rows="${n}" maxlength="${limit}" spellcheck="false" placeholder=" " required>${esc(v)}</textarea>` : `<input id="${id}" value="${esc(v)}" maxlength="${limit}" placeholder=" " required>`}</label>`;
  const pick = (id, l, options) =>
      `<label>${esc(l)}<select required id="${id}">${options.map((t, i) => `<option value="${t ? 'x' + i : ''}">${esc(t || 'Choose…')}</option>`).join('')}</select></label>`,
    ix = (id) => $(id).selectedIndex,
    txt = (id) => $(id).selectedOptions[0].textContent;
  const num = (id, l, v, min = 0, max = 1e8, step = 'any') =>
      `<label>${esc(l)}<input required type="number" inputmode="decimal" id="${id}" min="${min}" max="${max}" step="${step}" value="${v}"></label>`,
    amount = (n) => n.toLocaleString('en-US', { maximumFractionDigits: 4 }),
    button = (id, t) => `<button type="button" id="${id}">${t}</button>`,
    link = (u, t) => `<a target="_blank" rel="noreferrer noopener" href="${u}">${t} ↗</a>`;
  const guides = {
    linkedin: [
      'The DM That Moved Me to Europe',
      'Translate the same evidence into your LinkedIn headline and experience section.',
    ],
    devops: ['From Tester to Lead', 'Connect the build and release skills you plan to practise.'],
    cloud: ['The Cloud Nobody Explained to You', 'Compare cloud design choices before your next review.'],
    azure: ['The Azure Questions I Ask', 'Rehearse a design trade-off before an Azure interview.'],
    kube: ['After kubectl apply', 'Trace how a deployment becomes a serving endpoint.'],
    terraform: ['Read the Plan', 'Practise reading state and replacement changes together.'],
    agents: ['The $847 Afternoon', 'Compare the cost controls you can put around repeated calls.'],
    aifactory: [
      'Build the AI Software Factory',
      'Design independent tests and rollout controls for AI-written code.',
    ],
  };
  let key = '',
    report = '',
    carry = null,
    example = false;
  const apps = {
    incident: () => window.warRoom(surface),
    review: () => window.designLab(surface),
    economics: () => window.aiLab(surface),
  };
  function focusOn(el) {
    el.tabIndex = -1;
    el.focus({ preventScroll: true });
    el.scrollIntoView({ block: 'start' });
  }
  function result(title, content, guide = '', after = '') {
    const target = $('report');
    target.innerHTML = `<article class="answer" id="brief"><small>${example ? 'Fictional example · replace before using' : 'Your worksheet'}</small><h2>${esc(title)}</h2>${content}</article><div class="rowlab"><button type="button" class="go" id="pdfReport">Print / Save PDF</button><button type="button" id="download">Download notes (.txt)</button>${button('revise', 'Edit inputs')}</div><details><summary>View or copy plain text</summary><label>Worksheet<textarea readonly id=plain rows=8></textarea></label></details>${after}`;
    report =
      labels[key][0] +
      '\n\n' +
      $('brief').innerText +
      '\n' +
      Array.from($('brief').querySelectorAll('a'), (a) => a.href).join('\n');
    $('pdfReport').onclick = () => window.print();
    $('plain').value = report;
    $('plain').onfocus = () => $('plain').select();
    $('download').onclick = () => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([report], { type: 'text/plain;charset=utf-8' }));
      a.download = key + '-worksheet.txt';
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    };
    $('revise').onclick = () => focusOn($('entry'));
    if (guide && Object.hasOwn(guides, guide)) {
      const [name, why] = guides[guide];
      target.insertAdjacentHTML(
        'beforeend',
        `<div class="reading"><small>Optional reading · paid guide</small><p>${why} ${link('https://vamsipenmetsa.gumroad.com/l/' + guide, name)}</p></div>`,
      );
    }
    focusOn($('brief'));
  }
  function form(markup, action, run, demo) {
    bench.innerHTML = `<form id="entry" autocomplete="off"><article>${demo ? `<div class="rowlab">${button('try', 'Load worked example')}${button('blank', 'Start fresh')}</div>` : ''}${markup}<div class="rowlab"><button type=submit class="go">${action} →</button></div></article></form><div id="report"></div>`;
    const entry = $('entry');
    entry.oninput = (e) => {
      e.target.setCustomValidity('');
      $('report').replaceChildren();
      report = '';
    };
    entry.addEventListener(
      'invalid',
      (e) => {
        if (e.target.closest('details')) e.target.closest('details').open = true;
      },
      true,
    );
    entry.onsubmit = (e) => {
      e.preventDefault();
      for (const t of entry.querySelectorAll('textarea:required,input:required'))
        if (!t.value.trim()) {
          t.setCustomValidity('Add a specific detail.');
          t.reportValidity();
          return;
        }
      run();
    };
    if (demo) {
      $('try').onclick = () => {
        if (key === 'resume') {
          $('fileStatus').textContent = '';
          $('match').replaceChildren();
          entry.querySelector('button[type=submit]').hidden = false;
        }
        entry.reset();
        for (const f of entry.querySelectorAll('input,textarea,select')) f.setCustomValidity('');
        demo();
        example = true;
        $('report').replaceChildren();
        entry.requestSubmit();
      };
      $('blank').onclick = () => {
        example = false;
        carry = null;
        apps[key]();
        focusOn($('entry'));
      };
    }
  }
  function load(obj) {
    for (const [k, v] of Object.entries(obj)) {
      if ($(k).tagName === 'SELECT') $(k).selectedIndex = v;
      else $(k).value = v;
    }
  }
  function open() {
    key = location.hash.slice(1);
    const active = Object.hasOwn(apps, key);
    $('directory').hidden = active;
    $('station').hidden = !active;
    bench.replaceChildren();
    report = '';
    example = false;
    if (active && key !== 'practice' && key !== 'switch') carry = null;
    if (active) {
      const [q, desc, kind] = labels[key];
      $('category').textContent = kind;
      $('question').textContent = q;
      $('lead').textContent = desc;
      document.title = q + ' | Vamsi Penmetsa';
      apps[key]();
      requestAnimationFrame(() => {
        if (!$('station').hidden) focusOn($('station'));
      });
    } else {
      document.title = 'Free résumé, interview, cloud and AI tools | Vamsi Penmetsa';
      if (['cost', 'uptime'].includes(key)) $('utility').open = true;
      if (['work', 'build', 'ai', 'cost', 'uptime', 'vp-main'].includes(key)) $(key).scrollIntoView();
    }
  }
  $('erase').onclick = () => {
    carry = null;
    open();
  };
  const aliases = [
    ['kubernetes', 'k8s'],
    ['terraform', 'tf'],
    ['amazon web services', 'aws'],
    ['continuous integration', 'ci'],
    ['continuous delivery', 'cd'],
    ['postgresql', 'postgres'],
    ['google cloud', 'gcp'],
    ['monitoring', 'observability'],
    ['pipelines', 'pipeline'],
    ['testing', 'tested', 'tests'],
    ['reports', 'reporting', 'report'],
    ['deployments', 'deployment', 'deployed', 'deploy'],
  ];
  const stop = new Set(
    'a the to in and or on at of i our their have with knowledge experience job skills for you working work must ability good preferred years required using strong your can hands practical please as team an we'.split(
      ' ',
    ),
  );
  function words(t) {
    t = t.toLowerCase();
    for (const g of aliases) for (const a of g) if (a.includes(' ')) t = t.replaceAll(a, g[1]);
    return new Set(
      (t.match(/[\p{L}][\p{L}\p{N}+#]*/gu) || [])
        .filter((w) => !stop.has(w))
        .map((w) => aliases.find((g) => g.includes(w))?.[0] || w),
    );
  }
  function lines(t) {
    return t
      .split(/\n+|[•;]|(?<=[.!?])\s+/)
      .map((s) => s.replace(/^[-*\s]+/, '').trim())
      .filter(Boolean);
  }
  const transfer = () =>
    `<div class="rowlab">${button('sendInterview', 'Use these facts in rehearsal')}${button('sendPlan', 'Use these facts in my plan')}</div><p class="sub">Only the confirmed requirement, action, outcome and proof move to another exercise when you choose. Only saved milestone ticks can persist on this device.</p>`;
  apps.resume = () => {
    form(
      `<h2>Compare the work, not the keywords</h2><p>Paste up to 12 requirements, one per line. Skip benefits and company information. Paste only relevant résumé bullets.</p>${field('jd', 'Job requirements', '', 5, 6000)}${field('cv', 'Résumé excerpts', '', 6, 12000)}<p class="sub">English phrase matching suggests one line per requirement. It can miss synonyms and cannot tell what you did. You decide what the evidence supports.</p><details><summary>Load plain text files locally</summary><p>Use UTF-8 .txt or .md files. For a PDF or Word file, paste selected text above. Nothing is uploaded.</p><label>Requirements<input id="jobFile" type="file" accept=".txt,.md"></label><label>Résumé<input id="cvFile" type="file" accept=".txt,.md"></label><p role="status" id="fileStatus"></p></details><div id="match"></div>`,
      'Find candidate evidence',
      () => {
        const req = lines(val('jd')),
          cv = lines(val('cv')).slice(0, 120);
        if (!req.length || !cv.length || req.length > 12 || lines(val('cv')).length > 120) {
          $('match').textContent = 'Add 1–12 specific requirements and 1–120 résumé lines.';
          return;
        }
        const candidates = cv.map((s) => [s, words(s)]);
        const suggested = req.map((r) => {
          const need = words(r);
          const pool = candidates
            .map(([s, set]) => [s, [...need].filter((w) => set.has(w))])
            .filter(([, shared]) => shared.length)
            .sort((a, b) => b[1].length - a[1].length);
          const relevant = pool.filter(([s]) => !lab.negative.test(s));
          const best = relevant[0] || ['', []];
          return [...best, pool.length - relevant.length];
        });
        $('match').innerHTML =
          `<h2>Which claims can you defend?</h2>` +
          req
            .map(
              (r, i) =>
                `<div class="well"><b>${i + 1}. ${esc(r)}</b><blockquote>${esc(suggested[i][0] || 'No affirmative match. Check the wording and your experience.')}</blockquote><p class="sub">${suggested[i][1].length ? 'Shared terms: ' + esc(suggested[i][1].join(', ')) : 'No affirmative shared terms.'} ${suggested[i][0] ? lab.caution(suggested[i][0]) : ''} ${suggested[i][2] ? suggested[i][2] + ' line(s) excluded for negative or uncertain wording. Review manually.' : ''}</p>${pick('status' + i, 'Have you personally done this?', ['Not classified', 'Yes, the line shows my work', 'Yes, but the line is missing or vague', 'No, I need practice', 'Clarify the requirement first'])}</div>`,
            )
            .join('') +
          pick('priority', 'Which requirement will you work on now?', req) +
          `<div id="proof"></div><button type=button class=go id=finish>Build my application worksheet →</button>`;
        const drafts = new Map();
        let previous = null;
        function update() {
          if (previous !== null && $('act')) drafts.set(previous, ['act', 'outcome', 'proofSrc'].map(val));
          const i = ix('priority'),
            yes = [1, 2].includes(ix('status' + i));
          $('proof').innerHTML = yes
            ? `<p>Use only facts you could explain to an interviewer.</p>${field('act', 'My personal action', ix('status' + i) === 1 ? suggested[i][0] : '', 2, 1200)}${field('outcome', 'Observable result', '', 2)}${field('proofSrc', 'How I verified it', '', 2)}<label><input type="checkbox" id="profile"> I also need to update my LinkedIn profile</label>`
            : '';
          previous = i;
          if (yes && drafts.has(i))
            ['act', 'outcome', 'proofSrc'].forEach((k, pos) => ($(k).value = drafts.get(i)[pos]));
        }
        $('entry').querySelector('button[type=submit]').hidden = true;
        $('match').onchange = (e) => {
          if (e.target.id === 'priority' || e.target.id === 'status' + ix('priority')) update();
        };
        $('finish').onclick = () => {
          const i = ix('priority'),
            type = ix('status' + i);
          if (!type) {
            $('status' + i).focus();
            $('status' + i).setCustomValidity('Choose your level of experience.');
            $('status' + i).reportValidity();
            return;
          }
          const tips = [
            'Check before applying.',
            'Keep the claim and prepare your evidence.',
            'Add one action and the result you checked.',
            'Practise on a small project. Do not claim professional experience.',
            'Ask what a successful first month involves.',
          ];
          const table =
            '<p>Suggestions are based on wording, not proof of experience. Status reflects your selections.</p><ol>' +
            req
              .map(
                (r, j) =>
                  `<li><b>${esc(r)}</b> · ${esc(txt('status' + j))}<br>${esc(suggested[j][0] || 'No suggested line')}<br>${tips[ix('status' + j)]}</li>`,
              )
              .join('') +
            '</ol>';
          if (type > 2) {
            result(
              type === 3 ? 'Build one piece of evidence' : 'Clarify scope first',
              table +
                `<p>Priority: ${esc(req[i])}. ${type === 3 ? 'Choose a small project with a pass/fail check. Save the result and label it as practice.' : 'Ask the hiring team: Which project would require this, and what would I own?'}</p>`,
              '',
              button('gapProject', 'Use requirement in a practice plan'),
            );
            $('gapProject').onclick = () => {
              carry = { facts: [], gap: req[i], example };
              location.hash = 'switch';
            };
            return;
          }
          if (lab.negative.test(val('act'))) {
            $('act').setCustomValidity(
              'This may deny or qualify ownership. Use a specific affirmative action, or change the classification.',
            );
          }
          if (!$('entry').reportValidity()) return;
          const facts = [req[i], val('act'), val('outcome'), val('proofSrc')];
          if (facts.some((t) => !t)) return;
          const [r, a, o, p] = facts.map(esc);
          result(
            'One claim to check before you apply',
            `<h3>Working résumé line</h3><blockquote>${a.replace(/[.]$/, '')}. ${o}</blockquote><p>Evidence: ${p}</p><h3>Recruiter note</h3><p>I saw your requirement for ${r}. One example from my work: ${a} · ${o}. Would that match the scope of this role?</p><h3>Questions to rehearse</h3><ol>${lab
              .questions(facts[1] + ' ' + facts[0])
              .map((q) => '<li>' + esc(q) + '</li>')
              .join('')}</ol><h3>Requirement map</h3>${table}`,
            $('profile').checked ? 'linkedin' : '',
            transfer(),
          );
          for (const [id, k] of [
            ['sendInterview', 'practice'],
            ['sendPlan', 'switch'],
          ])
            $(id).onclick = () => {
              carry = { facts, example };
              location.hash = k;
            };
        };
        focusOn($('match'));
      },
      () =>
        load({
          jd: 'Monitor Kubernetes deployments\nTerraform modules\nMaintain CI pipelines',
          cv: 'Worked on K8s deployments\nAdded a failed-build alert to our continuous integration pipeline',
        }),
    );
    for (const [file, area] of [
      ['jobFile', 'jd'],
      ['cvFile', 'cv'],
    ]) {
      const input = $(file),
        target = $(area),
        notice = $('fileStatus');
      input.onchange = async () => {
        const f = input.files[0];
        if (!f) return;
        try {
          if (f.size > 60000 || !/[.](txt|md)$/i.test(f.name)) throw Error();
          const text = new TextDecoder('utf-8', { fatal: true }).decode(await f.arrayBuffer());
          if (!text.trim() || text.length > target.maxLength || text.includes('\0')) throw Error();
          if (!target.isConnected || input.files[0] !== f) return;
          target.value = text;
          target.dispatchEvent(new Event('input', { bubbles: true }));
          notice.textContent = 'Text loaded. Remove any sensitive details and check line breaks.';
        } catch {
          notice.textContent =
            'Paste selected plain text instead. Maximum ' + target.maxLength + ' characters.';
        } finally {
          input.value = '';
        }
      };
    }
    for (const id of ['jd', 'cv'])
      $(id).addEventListener('input', () => {
        $('match').replaceChildren();
        $('entry').querySelector('button[type=submit]').hidden = false;
      });
  };

  const surface = {
    $,
    bench,
    esc,
    field,
    pick,
    ix,
    txt,
    num,
    val,
    button,
    link,
    focusOn,
    result,
    form,
    load,
    amount,
    demo: (action, facts) => {
      if (action === 'example') example = true;
      if (action === 'reset') {
        carry = null;
        open();
      }
      if (action === 'practice') {
        carry = { example, facts };
        location.hash = 'practice';
      }
    },
  };
  const lab = window.careerLabs(surface);
  function handoff(fn) {
    const bundle = carry;
    carry = null;
    example = !!bundle?.example;
    fn(bundle);
  }
  apps.switch = () => handoff(lab.plan);
  apps.practice = () => handoff(lab.mock);
  const locations = [
    [
      'UK',
      'GBP',
      'Skilled Worker visa',
      'https://www.gov.uk/skilled-worker-visa',
      'https://www.gov.uk/government/publications/register-of-licensed-sponsors-workers',
    ],
    [
      'Netherlands',
      'EUR',
      'Highly skilled migrant',
      'https://ind.nl/en/residence-permits/work/highly-skilled-migrant',
      'https://ind.nl/en/public-register-recognised-sponsors/public-register-regular-labour-and-highly-skilled-migrants',
    ],
  ];
  apps.move = () => {
    form(
      `<h2>Check one offer at a time</h2><p>Research planner only. Use your own estimates in the destination currency. No tax, sponsorship or legal eligibility prediction.</p>${pick('country', 'Destination', ['UK · GBP', 'Netherlands · EUR'])}${field('position', 'Profession, relevant experience and skill')}${field('employer', 'Legal employer on the offer or vacancy')}
 <div id="official"></div>${pick('evidence', 'Sponsorship evidence', ['Not checked', 'Employer found in official register only', 'Employer confirmed support for this specific role', 'Employer says no support', 'I already have work rights'])}<div class="pair">${num('salary', 'Monthly take-home estimate', '', 0)}${num('living', 'Monthly rent + other living costs', '')}${num('moving', 'One-time move costs', '')}${num('goal', 'Target monthly savings', '')}</div>`,
      'Check my assumptions',
      () => {
        const [place, unit, path, url, reg] = locations[ix('country')],
          left = +val('salary') - val('living'),
          gap = left - val('goal'),
          status = ix('evidence');
        const needs = [
          'Match the legal name to the official register, then ask about this vacancy.',
          'A listed employer may still decline sponsorship for this job. Ask in writing.',
          'Confirm who files the application and who pays each fee. Verify route requirements separately.',
          'If you need sponsorship, pause this application unless the position changes.',
          'Verify that your permission covers this job before accepting.',
        ];
        result(
          status === 3
            ? 'Resolve work permission first'
            : gap < 0
              ? 'Below your savings target'
              : status < 2
                ? 'Check sponsorship before committing'
                : 'Verify the offer in writing',
          `<p>${place} · ${esc(val('position'))} · ${esc(val('employer'))}</p><h3>${unit} ${amount(left)} monthly surplus</h3><p>${val('salary')} take-home − ${val('living')} living costs. ${unit} ${amount(Math.abs(gap))} ${gap < 0 ? 'below' : 'above or at'} your target. ${+val('moving') === 0 ? 'No upfront costs entered.' : left > 0 ? Math.ceil(val('moving') / left) + ' months to recover ' + val('moving') + ' from all surplus.' : 'No positive surplus to fund the move.'}</p><p>If costs rise 10%, your surplus becomes ${unit} ${amount(left - val('living') * 0.1)}.</p><h3>${esc(txt('evidence'))}</h3><p>${needs[status]}</p><ol><li>Verify right to work, role, gross pay rules, dates and required documents directly. Net pay above is only for budgeting.</li><li>Ask: Can the employing entity support this role, location and start date? Which costs are reimbursed?</li><li>Get written terms before paying a deposit. Budget for the first payday.</li></ol>${link(url, path)} · ${link(reg, 'Official register')}<p>Resource links checked 2 Jan 2027. Recheck at application time. No live register lookup.</p>`,
        );
      },
      () => {
        load({
          position: 'Platform engineer · three years · Linux',
          employer: 'Example Systems Ltd (fictional)',
          salary: 3400,
          living: 2500,
          moving: 3600,
          goal: 750,
        });
        sources();
      },
    );
    function sources() {
      const [place, , path, url, reg] = locations[ix('country')];
      $('official').innerHTML =
        link(url, path) +
        ' · ' +
        link(reg, 'Check legal name') +
        (place === 'Netherlands'
          ? '<p class="sub">Register example: Allianz Technology SE, 72029854 (1 Dec 2026 snapshot). This is not evidence of a vacancy.</p>'
          : '<p class="sub">Register examples: Arm Limited and Amazon UK Services Ltd, Skilled Worker route (31 Dec 2026 snapshot). This does not establish a current vacancy or sponsorship for your role.</p>');
    }
    $('country').onchange = () => {
      sources();
      for (const id of ['salary', 'living', 'moving', 'goal', 'employer']) $(id).value = '';
      $('evidence').selectedIndex = 0;
    };
    sources();
  };

  const controls = [
    [
      'Availability',
      'Can the service lose one instance?',
      'Drain one sandbox instance during representative traffic. Record failed requests and recovery time.',
    ],
    [
      'Scale',
      'Can it handle the expected peak?',
      'Replay a representative peak in a test environment. Record latency, queue growth and the first saturated resource.',
    ],
    [
      'Access',
      'Is sensitive access restricted and reviewed?',
      'Review the assigned roles and documented approvals with the data owner. Remove unneeded grants through change control.',
    ],
    [
      'Recovery',
      'Can you restore the data within your target?',
      'Restore a backup into an isolated environment. Verify record integrity and measure time and data loss against the target.',
    ],
    [
      'Observability',
      'Will a user-visible failure alert the right person?',
      'Simulate a failed request in staging. Time the alert and confirm who acknowledges it.',
    ],
    [
      'Cost',
      'Can you contain unexpected spend?',
      'Price a peak day and identify who can stop nonessential work. A billing alert alone is not a spending cap.',
    ],
    [
      'Ownership',
      'Has someone rehearsed stopping a release?',
      'Name the rollback owner and time a reversal. Check pending writes and compatibility with the previous version.',
    ],
  ];
  apps.checklist = () => {
    form(
      `<h2>What happens when this fails?</h2>${field('system', 'Service and customer impact')}${pick('impact', 'Biggest consequence', ['Unavailability', 'Incorrect or lost records', 'Confidentiality breach', 'Cost overrun'])}<p>Select the strongest evidence you have for the current version. Unknown is a useful answer.</p>` +
        controls
          .map(([topic, q], i) =>
            pick('c' + i, topic + ' · ' + q, [
              'Unknown',
              'Known gap',
              'Documented only',
              'Tested with evidence',
            ]),
          )
          .join('') +
        field('owner', 'Person or team responsible'),
      'Prioritise my review',
      () => {
        const lead = [0, 3, 2, 5][ix('impact')],
          order = [...new Set([lead, 2, 3, 6, 0, 4, 1, 5])];
        const missing = order.filter((i) => ix('c' + i) !== 3),
          given = order.filter((i) => ix('c' + i) === 3);
        result(
          missing.length
            ? 'Check ' + controls[missing[0]][0].toLowerCase() + ' first'
            : 'Ask for an independent review',
          `<p>${esc(val('system'))} · ${esc(val('owner'))}</p><p>Priority scenario: ${esc(txt('impact'))}. First: the failure you ranked highest. Then access, restore, ownership and operational checks. This is self-reported evidence, not launch approval.</p><ol>` +
            missing
              .map((i) => `<li><b>${controls[i][0]} · ${txt('c' + i)}</b><br>${controls[i][2]}</li>`)
              .join('') +
            `</ol><h3>Reported as tested</h3><p>${given.map((i) => controls[i][0]).join(', ') || 'None yet'}. Attach the test date, version, measured result and decision owner. Recheck after material changes.</p>${link('https://learn.microsoft.com/en-us/azure/well-architected/pillars', 'Architecture review principles')}`,
          missing.some((i) => [0, 1, 3].includes(i)) ? 'cloud' : '',
        );
      },
      () =>
        load({
          system: 'Booking API · orders may be lost',
          impact: 1,
          c0: 3,
          c1: 2,
          c2: 3,
          c3: 0,
          c4: 3,
          c5: 1,
          c6: 2,
          owner: 'Service team',
        }),
    );
  };
  const plans = [
    [
      'A renamed bucket',
      '- aws_s3_bucket.logs\n+ aws_s3_bucket.audit\n  bucket = "orders-archive" (unchanged)\nPlan: 1 add, 0 change, 1 destroy.',
      'The intent is to rename a Terraform label only. The archive contains retained records.',
      1,
      'The state address changed. With a supported Terraform version and the same object, record the move from aws_s3_bucket.logs to aws_s3_bucket.audit. Review a fresh plan for the move, not creation or destruction. A backup is not authorisation to delete records.',
    ],
    [
      'Drift during an incident',
      'Outside Terraform: replicas 3 → 8\nPlanned update: replicas 8 → 3\nPlan: 0 add, 1 change, 0 destroy.',
      'An incident team increased capacity. The traffic surge may still be active. You do not own the incident.',
      2,
      'An in-place update can remove serving capacity. Ask the incident owner whether the override is still needed. Check saturation, reconcile the desired count and review a fresh plan.',
    ],
    [
      'A dependent replacement',
      '-/+ network.edge (new ID)\n-/+ gateway.orders (depends on edge)\nPlan: 2 add, 0 change, 2 destroy.',
      'The ticket only requests a tag. No cutover plan or maintenance window exists.',
      1,
      'The replacement crosses a dependency. Stop the change. Identify the attribute requiring replacement, separate it from tagging and require a migration, approval and reversal plan.',
    ],
    [
      'An isolated tag',
      '~ compute.sandbox\n  tags.owner: old-team → lab-team\nPlan: 0 add, 1 change, 0 destroy.',
      'The sandbox owner approved the exact change. Tags are informational only. Correct state, current reviewed plan, policy checks and change window are confirmed.',
      0,
      'The reviewed change matches the request. Approval applies only to this plan and scope. Recheck if state, dependencies or policy change.',
    ],
  ];
  apps.plan = () => {
    form(
      `<h2>Review before revealing the answer</h2>${pick(
        'tf',
        'Fictional plan excerpts · simplified',
        plans.map((p) => p[0]),
      )}<div id="snippet"></div>${pick('vote', 'Your decision', ['', 'Approve this plan', 'Request changes', 'Hold for owner evidence'])}${field('reason', 'What line supports your decision?', '', 2)}`,
      'Reveal worked review',
      () => {
        const [name, diff, intent, answer, why] = plans[ix('tf')];
        result(
          ix('vote') === answer + 1 ? 'Same decision. Compare your reason.' : 'Revisit the evidence',
          `<h3>${name}</h3><pre>${esc(diff)}</pre><p>${intent}</p><p>You chose ${txt('vote')}: ${esc(val('reason'))}</p><h3>Worked answer: ${$('vote').options[answer + 1].textContent}</h3><p>${why}</p><p>Review the full plan and provider behaviour in your own environment. This excerpt is not approval to apply.</p>${link('https://developer.hashicorp.com/terraform/language/modules/develop/refactoring', 'Terraform refactoring reference')}`,
          'terraform',
        );
      },
    );
    function show() {
      const [, diff, scope] = plans[ix('tf')];
      $('snippet').innerHTML = `<pre>${esc(diff)}</pre><p>${scope}</p>`;
      $('vote').selectedIndex = 0;
      $('reason').value = '';
    }
    $('tf').onchange = show;
    show();
  };

  const costFields = [
    ['tasks', 'Monthly tasks', 1000, 1, 1e7, 1],
    ['manual', 'Manual minutes per task', 10, 0, 10000],
    ['rate', 'Staff cost per hour ($)', 30, 0, 100000],
    ['review', 'Review minutes per task', 3, 0, 10000],
    ['accept', 'Accepted after review (%)', 80, 0, 100],
    ['calls', 'AI calls per task, including retries', 3, 1, 100000],
    ['input', 'Average input tokens per call', 1800],
    ['output', 'Average output tokens per call', 400],
    ['inRate', 'Input $ per million tokens', 3],
    ['outRate', 'Output $ per million tokens', 15],
    ['cached', 'Input served from cache (%)', 20, 0, 100],
    ['cacheRate', 'Cache read $ per million', 0.3],
    ['extras', 'Tools and other fees per task ($)', 0.02],
    ['fixed', 'Monthly hosting + licences ($)', 120],
    ['setup', 'One-time setup ($)', 600],
    ['months', 'Months to spread setup cost', 6, 1, 120, 1],
    ['surge', 'Traffic multiplier', 2, 1, 100],
  ];
  function economics(x) {
    const inputBill = (x.input * ((1 - x.cached / 100) * x.inRate + (x.cached / 100) * x.cacheRate)) / 1e6;
    const api = x.calls * (inputBill + (x.output * x.outRate) / 1e6),
      labor = (x.manual * x.rate) / 60,
      review = (x.review * x.rate) / 60,
      fallback = (1 - x.accept / 100) * labor;
    const fixed = x.fixed + x.setup / x.months,
      unit = api + x.extras + review + fallback,
      gain = labor - unit,
      net = x.tasks * gain - fixed;
    return {
      api,
      labor,
      review,
      fallback,
      fixed,
      unit,
      gain,
      net,
      breakEven: gain > 1e-9 ? Math.max(1, Math.ceil(fixed / gain - 1e-9)) : null,
    };
  }
  const dollars = (n) =>
    Math.abs(n) > 0 && Math.abs(n) < 0.00005
      ? (n < 0 ? '-' : '') + '<$0.00005'
      : new Intl.NumberFormat('en-US', {
          style: 'currency',
          currency: 'USD',
          maximumFractionDigits: Math.abs(n) < 1 ? 4 : 2,
        }).format(n);
  apps.estimate = () => {
    const inputs = costFields.map(([k, t, v, ...args]) => num(k, t, '', ...args));
    form(
      `<h2>Compare the same finished work</h2><p>Assume every rejected AI draft gets a full manual redo. Include time checking every draft. All money is in USD.</p>${field('task', 'Workflow')}<div class="pair">${inputs.slice(0, 5).join('')}</div><details id="rates"><summary>Calls, token rates, caching and overheads</summary><div class="pair">${inputs.slice(5).join('')}</div></details><p class="sub">Initial fictional defaults (expand to change): 3 calls, 1,800 input and 400 output tokens per call. $3/$15 per million, 20% cache reads at $0.30. $0.02 extras per task, $120/month plus $600 over six months. Stress test at 2×. Replace with actual rates including cache-write fees.</p>`,
      'Compare monthly costs',
      () => {
        const x = Object.fromEntries(costFields.map(([k]) => [k, +val(k)]));
        const { api, labor, review, fallback, fixed, unit, gain, net, breakEven } = economics(x),
          n = x.tasks,
          total = unit * n + fixed;
        const costs = [
          ['AI calls', api, 'Inspect repeated calls and shorten unnecessary context.'],
          [
            'human review',
            review,
            'Time the slowest review step. Automate a check without lowering the acceptance bar.',
          ],
          [
            'manual rework',
            fallback,
            'Sample rejected drafts. Separate errors you can fix from tasks that should stay manual.',
          ],
          ['fixed costs', fixed / n, 'Compare a smaller hosting tier or shared capacity.'],
          ['tool fees', x.extras, 'Check third-party calls and cache-write charges.'],
        ].sort((a, b) => b[1] - a[1]);
        const caption =
          Math.abs(net) < 0.005
            ? 'Near break-even'
            : dollars(Math.abs(net)) + (net > 0 ? ' lower monthly cost' : ' higher monthly cost');
        result(
          caption,
          `<p>${esc(val('task'))}: ${amount(n)} finished tasks. Manual ${dollars(labor * n)} vs assisted ${dollars(total)} per month.</p><h3>${dollars(total / n)} per completed task</h3><p>${amount((n * x.accept) / 100)} expected accepted drafts. AI calls and tool fees per accepted draft, including failed attempts: ${x.accept ? dollars(((api + x.extras) * 100) / x.accept) : 'undefined because none pass'}. The completed cost above also counts review, manual fallback and overheads.</p><ul>${costs.map(([k, v]) => `<li>${k}: ${dollars(v * n)} / month</li>`).join('')}</ul><p>${breakEven ? 'At least ' + amount(breakEven) + ' tasks/month cover fixed costs at these rates.' : Math.abs(gain) < 1e-9 && fixed === 0 ? 'Both options cost the same at every volume.' : 'Volume alone cannot deliver savings at these rates.'}</p><h3>Change one assumption</h3><p>${costs[0][1] ? costs[0][2] : 'Check the zero costs before budgeting.'} One extra review minute costs ${dollars((n * x.rate) / 60)} per month.</p><p>At ${x.surge}× volume: ${dollars(unit * n * x.surge + fixed)} assisted vs ${dollars(labor * n * x.surge)} manual. Assumes no tier changes or staffing constraints. Freed time is not necessarily cash saved.</p><h3>Inputs used</h3><p>${costFields.map(([k, l]) => l + ': ' + x[k]).join(' · ')}</p><p>Assisted = calls + fees + checking every task + manual cost of rejected work + overheads. Check actual quality on comparable work.</p>${link('https://www.finops.org/framework/capabilities/unit-economics/', 'Unit economics')}`,
          api * n > 0 && x.calls > 1 ? 'agents' : '',
          '<a href="#pilot">Check whether automation is appropriate →</a>',
        );
      },
      () => {
        load({
          task: 'Draft customer replies',
          ...Object.fromEntries(costFields.map(([k, , v]) => [k, v])),
        });
      },
    );
    for (const [k, , v] of costFields.slice(5)) $(k).value = v;
  };
  apps.pilot = () => {
    form(
      `<h2>Where should automation stop?</h2>${field('workflow', 'Current task and bottleneck')}${pick('domain', 'Use case', ['Coding and tests', 'Documents or support', 'Other'])}${pick('risk', 'Worst credible error', ['Easy to reverse', 'A customer sees a wrong answer', 'Money, rights or safety affected'])}${pick('quality', 'Can someone independently tell if it is correct?', ['No reliable check yet', 'Named reviewer with examples', 'Independent automated checks plus reviewer'])}${pick('data', 'Are these inputs approved for this use?', ['Not confirmed', 'Yes, scope documented'])}${pick('stop', 'Can a person stop and reconcile the work?', ['Unknown', 'Yes, tested'])}${num('volume', 'Trial cases', 50, 1, 100000, 1)}${num('allowed', 'Maximum non-critical mistakes in trial', 1, 0, 100000, 1)}${field('manager', 'Who reviews exceptions?')}${field('baseline', 'What manual cost or delay would make this worth testing?', '', 2)}`,
      'Design a safe pilot',
      () => {
        const count = +val('volume'),
          limit = +val('allowed');
        if (limit >= count) {
          $('allowed').setCustomValidity('The limit must be smaller than the trial size.');
          $('allowed').reportValidity();
          return;
        }
        const gaps = [
          !ix('data') ? 'Confirm data handling and permitted tools. Use invented data until cleared.' : '',
          !ix('quality') ? 'Write independent expected outcomes before generating answers.' : '',
          !ix('stop')
            ? 'Rehearse turning off the path, preserving pending work and reconciling past actions.'
            : '',
        ].filter(Boolean);
        const outcome = gaps.length
          ? 'Hold the live pilot'
          : ix('risk') === 2
            ? 'Shadow mode only'
            : 'Test drafts with human approval';
        result(
          outcome,
          `<p>${esc(val('workflow'))} · ${txt('risk')}. Review owner: ${esc(val('manager'))}. Success criterion: ${esc(val('baseline'))}.</p><ol>${gaps.map((g) => `<li>${g}</li>`).join('')}<li>Baseline the current workflow on ${count} examples. Include edge cases, track time and use the same acceptance rules for both methods.</li><li>${ix('domain') === 0 ? 'Have someone other than the author write boundary tests.' : 'Use independently reviewed examples, including missing and conflicting inputs.'} ${ix('risk') === 2 ? 'No write access or customer-facing action. Compare with human decisions offline.' : 'Keep a person responsible for every release.'}</li><li>Stop on any critical mistake or at non-critical mistake ${limit + 1}. Resume manual work. Record affected items, investigate and rerun the failed cases before restarting.</li></ol><p>A passing sample is not approval to automate. Review missed cases, oversight costs and residual risk with the named owner.</p>`,
          ix('domain') === 0 && ix('data') === 1 ? 'aifactory' : '',
          '<a href="#economics">Compare fully loaded costs →</a>',
        );
      },
      () =>
        load({
          workflow: 'Review generated patches against a returns policy',
          risk: 2,
          quality: 1,
          data: 1,
          manager: 'Release lead',
          baseline: 'Cut waiting time for the first review without increasing missed defects.',
        }),
    );
  };
  window.addEventListener('hashchange', open);
  window.addEventListener('pagehide', () => {
    carry = null;
    report = '';
    bench.replaceChildren();
  });
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) open();
  });
  if (document.readyState === 'complete') open();
  else document.addEventListener('DOMContentLoaded', open, { once: true });
})();
