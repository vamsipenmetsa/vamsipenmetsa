'use strict';
window.careerLabs = ({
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
  demo,
}) => {
  const references = [
    'https://docs.pytest.org/en/stable/how-to/parametrize.html',
    'https://docs.docker.com/get-started/docker-concepts/building-images/writing-a-dockerfile/',
    'https://docs.github.com/en/actions/get-started/understand-github-actions',
    'https://developer.hashicorp.com/terraform/tutorials/aws-get-started',
    'https://sre.google/sre-book/monitoring-distributed-systems/',
    'https://sre.google/workbook/incident-response/',
    'https://sre.google/workbook/canarying-releases/',
    'https://learn.microsoft.com/en-us/azure/reliability/concept-redundancy-replication-backup',
    'https://learn.microsoft.com/en-us/azure/well-architected/architect-role/architecture-decision-record',
    'https://www.finops.org/framework/capabilities/unit-economics/',
    'https://learn.microsoft.com/en-us/azure/architecture/patterns/queue-based-load-leveling',
    'https://learn.microsoft.com/en-us/power-bi/guidance/star-schema',
    'https://kubernetes.io/docs/concepts/workloads/autoscaling/horizontal-pod-autoscale/',
    'https://developer.hashicorp.com/terraform/language/modules/develop/refactoring',
    'https://learn.microsoft.com/en-us/azure/architecture/patterns/compensating-transaction',
  ];
  const skillBank = {
    test: [
      /\b(test(s|ing)?|pytest|selenium|postman|qa|regression|automation)\b/i,
      'Test the first failure',
      6,
      0,
      'A passing example can hide a broken boundary.',
      'Turn a rule into tests at, below and above a limit. Include one malformed record.',
      'A deliberate off-by-one change fails exactly the expected case.',
      'Test matrix and failing run',
      'Which case rules out the most plausible wrong implementation?',
    ],
    image: [
      /docker|container|image build/i,
      'Package a reproducible run',
      5,
      1,
      'Remove the dependency on your laptop.',
      'Put your test or service into a minimal image. Specify a build context and an explicit command.',
      'A peer can reproduce the same result in a clean environment without your local files.',
      'Build recipe and clean-run output',
      'Which dependency could silently change your result?',
    ],
    ci: [
      /pipeline|\bci\b|github actions|jenkins|continuous integration/i,
      'Make failure block delivery',
      7,
      2,
      'The test must change what ships.',
      'Run your check on a branch. Publish a versioned artefact only after a passing run.',
      'A broken change creates no releasable artefact. A fixed one has a traceable revision.',
      'Two contrasting runs and the workflow',
      'How do you know the right revision passed?',
    ],
    infra: [
      /infra|terraform|provision|\biac\b/i,
      'Review an environment change',
      8,
      3,
      'A small change can replace a resource.',
      'Compare two fictional Terraform plans: one updates a label, another replaces storage. No paid cloud resources needed.',
      'You can explain the affected object, state address and when to refuse the change.',
      'Annotated plan with stop conditions',
      'Why might a rename appear as a deletion?',
    ],
    observe: [
      /observ|metrics?|monitor|prometheus|alert/i,
      'Measure the user impact',
      6,
      4,
      'Utilisation alone cannot show a customer problem.',
      'Track successful requests, errors and tail latency for a local endpoint. Simulate a slow response.',
      'Your dashboard distinguishes a slow success from a failed request, even when CPU is low.',
      'Before and after charts',
      'Which symptom pages a person, and why?',
    ],
    incident: [
      /incident|outage|on.call|troubleshoot|triage|debug/i,
      'Lead a recovery drill',
      7,
      5,
      'A quick fix can make the next diagnosis impossible.',
      'Run the checkout drill. Preserve the first signal, choose a reversible intervention and send a status update.',
      'Show the user path recovering. State what remains unverified and who owns it.',
      'Incident timeline and postmortem',
      'Which observation would rule out your first hypothesis?',
    ],
    release: [
      /rollout|release|canary|rollback|deploy/i,
      'Own a release decision',
      8,
      6,
      'The final step needs an owner and a stop rule.',
      'Compare a canary with a control receiving similar traffic. Define the rollback owner and reversal step.',
      'A deliberately bad canary stops before full rollout. Confirm user recovery after rollback.',
      'Go or hold record and rollback evidence',
      'What changes if a database migration cannot be undone?',
    ],
    restore: [
      /recovery|restore|backup|disaster|rto|rpo/i,
      'Prove that restore works',
      8,
      7,
      'A backup timestamp cannot prove recovery.',
      'Restore a synthetic dataset into a clean location and time the operation.',
      'Compare record counts, sampled values and the newest recovered record to your declared recovery targets.',
      'Timed restore log',
      'How much data could still be missing?',
    ],
    adr: [
      /architect|trade.?off|design|decision record/i,
      'Defend a design',
      9,
      8,
      'A design must explain which option you rejected.',
      'Compare a queued worker and a synchronous endpoint for the same workload in the design lab.',
      'A peer can explain the rejected alternative and name a condition that reverses the decision.',
      'Architecture decision record',
      'Which assumption would you measure first?',
    ],
    cost: [
      /finops|budget|cost|economic/i,
      'Count usable outcomes',
      6,
      9,
      'A cheaper model can cost more per accepted answer.',
      'Compare two workflows on the same test set. Include rejected attempts and review minutes.',
      'The cost per accepted result reconciles to total spend and handles zero successes.',
      'Unit-cost comparison',
      'How much review time erases your saving?',
    ],
    queue: [
      /backpressure|queue|messag|async|load level/i,
      'Bound the backlog',
      8,
      10,
      'A queue delays work. It does not create capacity.',
      'Replay a burst using a spreadsheet of arrivals, worker capacity, backlog and age.',
      'Predict when the oldest task misses its deadline and show how you reject or defer excess work.',
      'Backlog chart and admission rule',
      'What protects the slowest dependency?',
    ],
    data: [
      /sql|report|reconcil|analytics|dataset/i,
      'Reconcile a disputed total',
      5,
      11,
      'Two reports can disagree without either query failing.',
      'Compare order count and event count using a sample with retries and a cancellation.',
      'A second analyst reproduces the result from your definition and input rows.',
      'Example rows, query and definition',
      'Which duplicate is legitimate?',
    ],
    scale: [
      /k8s|kubernetes|autoscal|hpa/i,
      'Test scaling limits',
      7,
      12,
      'More replicas can overload a database.',
      'Sketch a scaling policy with a target metric, cooldown and maximum replica count. Model a traffic spike.',
      'Your maximum respects a fixed connection budget even during rollout.',
      'Replica table and alert threshold',
      'Which metric changes before latency spikes?',
    ],
    eval: [
      /evaluation|\beval|model quality|llm|\bai\b/i,
      'Build a quality gate',
      8,
      0,
      'A plausible output can still violate a requirement.',
      'Write independent expected outcomes for ten synthetic requests. Include missing inputs and mandatory refusals.',
      'One known regression blocks promotion. Record every disagreement and route uncertain cases to review.',
      'Labelled cases and failing evaluation',
      'Who decides when two reviewers disagree?',
    ],
    process: [
      /process|approval|workflow|decision rights/i,
      'Trace an exception',
      5,
      14,
      'An automated step may succeed before the next one fails.',
      'Map a cancelled purchase after a payment was captured. Assign an owner to every reversal.',
      'A peer can reconcile the final ledger and explain which step needs manual approval.',
      'Process map and reconciliation',
      'What happens if the reversal itself fails?',
    ],
  };
  const tracks = [
    ['DevOps engineer', 'test image ci infra observe release'],
    ['Cloud engineer', 'infra observe restore incident adr'],
    ['AI platform engineer', 'test eval ci observe cost release'],
    ['Systems architect', 'observe queue restore cost adr'],
    ['Business analyst', 'data process test adr'],
    ['Site reliability engineer', 'observe incident scale restore release'],
  ];
  const depends = {
    ci: ['test'],
    incident: ['observe'],
    release: ['observe'],
    eval: ['test'],
    scale: ['observe'],
    queue: ['observe'],
    restore: ['infra'],
  };
  function route(target, focus, proven) {
    const done = new Set(proven),
      ordered = [];
    function add(k) {
      if (done.has(k)) return;
      for (const pre of depends[k] || []) add(pre);
      done.add(k);
      ordered.push(k);
    }
    if (focus) add(focus);
    for (const k of tracks[target][1].split(' ')) add(k);
    return ordered;
  }
  const keys = Object.keys(skillBank),
    storageKey = 'vp-milestones-1';
  function plan(carry) {
    form(
      `<h2>What could you prove in a new role?</h2><p>I moved from manual testing into automation and release engineering. Use one project to show the next responsibility you can take on.</p><div class="pair">${pick('from', 'Current work', ['Testing', 'Support', 'Platform / development', 'First job / student', 'Operations / reporting'])}${pick(
        'target',
        'Target role',
        tracks.map((t) => t[0]),
      )}${num('hours', 'Hours available each week', 5, 1, 40, 1)}${num('years', 'Years in your current line of work', 0, 0, 60)}</div>${field('strength', 'Skills and work you can show', '', 2, 8500)}${field('gap', 'One gap, for example: incident response', '', 1, 700)}${pick('focus', 'First project (overrides text matching)', ['Suggest from my gap', ...keys.map((k) => skillBank[k][1])])}<details><summary>Skip skills you have already demonstrated</summary><p>Only skip if you could show the finished work to a reviewer. A keyword alone never skips a step.</p>${keys.map((k) => `<label><input type="checkbox" id="proof-${k}"> ${skillBank[k][1]}</label>`).join('')}</details>`,
      'Build my sequence',
      () => {
        for (const k of keys) $('proof-' + k).setCustomValidity('');
        const matches = keys.filter((k) => skillBank[k][0].test(val('gap'))),
          focus = keys[ix('focus') - 1] || matches[0],
          proven = keys.filter((k) => $('proof-' + k).checked),
          target = ix('target'),
          hours = +val('hours');
        if (focus && proven.includes(focus)) {
          $('proof-' + focus).closest('details').open = true;
          $('proof-' + focus).setCustomValidity('Your first project cannot also be skipped.');
          $('proof-' + focus).reportValidity();
          $('proof-' + focus).setCustomValidity('');
          return;
        }
        const path = route(target, focus, proven),
          bridge = [
            'Convert an existing regression case into a release check.',
            'Turn a recurring support issue into a failure drill.',
            'Show the trade-off behind a change you owned.',
            'Choose a synthetic project and state that it was practice.',
            'Turn a repeated reconciliation into a verifiable check.',
          ][ix('from')];
        const skill = val('strength');
        const bridgeTask = /selenium|postman|pytest/i.test(skill)
          ? 'Use one existing browser or API test. Capture a failing response and preserve the smallest reproduction.'
          : /sql|report|spreadsheet/i.test(skill)
            ? 'Use a small query or report. Create a duplicate record and keep the expected total as your reference.'
            : /kubernetes|k8s|docker/i.test(skill)
              ? 'Start with a disposable service. Capture the exact revision, health check and first failure.'
              : /python|javascript|typescript/i.test(skill)
                ? 'Begin with one function you wrote. Make the input and expected output easy for another person to run.'
                : '';
        const start = keys.filter((k) => skillBank[k][0].test(val('strength')));
        let total = 0;
        const sequence = path
          .map((k, i) => {
            const [, name, effort, ref, why, act, pass, proof, probe] = skillBank[k],
              day = Math.floor((total * 7) / hours) + 1;
            total += effort;
            const end = Math.ceil((total * 7) / hours);
            return `<div class="milestone"><small>Days ${day}–${end} · ${effort} h · ${i ? 'Step ' + (i + 1) : 'Start here'}</small><h3>${name}</h3><p>${why}</p><p>${act}</p><p><b>Pass when:</b> ${pass}</p><p><b>Bring:</b> ${proof}.<br><b>Defend:</b> ${probe}</p>${link(references[ref], 'Official reference')}${k === 'incident' ? ' · <a href="#incident">Run incident →</a>' : k === 'adr' ? ' · <a href="#review">Open design lab →</a>' : k === 'cost' ? ' · <a href="#economics">Compare workflows →</a>' : ''}</div>`;
          })
          .join('');
        const checkpoint = [30, 60, 90]
          .map((day) => {
            let cost = 0;
            const active = path.find((k) => (cost += skillBank[k][2]) > (day * hours) / 7);
            return `<li>Day ${day} · ${active ? 'Work on: ' + skillBank[active][1] : 'Ask a reviewer to ' + { 30: 'repeat the project', 60: 'change one constraint', 90: 'challenge the weakest claim' }[day] + '.'}</li>`;
          })
          .join('');
        const initial = path.length
          ? `${total} hours · ${Math.ceil(total / hours)} weeks at ${hours} h/week`
          : 'Bring your evidence to a mock interview';
        result(
          initial,
          `<h3>${txt('from')} → ${txt('target')}</h3><p>${bridge} ${bridgeTask} ${+val('years') >= 2 ? 'Ask to shadow the owner of the next handover.' : 'Work in a sandbox with a reviewer.'}</p><p>Starting evidence: ${esc(val('strength'))}</p><p>Focus: ${esc(val('gap'))}. ${focus ? 'Start with the prerequisites for “' + skillBank[focus][1] + '”, then complete that project.' : 'No specific match. Using the role sequence. Select a project to override it.'} Estimates assume steady weekly availability, not a job timeline.</p><p>Skipped by you: ${proven.map((k) => skillBank[k][1]).join(', ') || 'none'}.</p><ol>${checkpoint}</ol><p>${path.map((k) => skillBank[k][1]).join(' → ')}</p>${sequence}<p>Possible starting skills (check yourself): ${start.map((k) => skillBank[k][1]).join(', ') || 'none identified by matching'}. Keep one anonymised project note for each completed check.</p>`,
          path.includes('ci') && target === 0 ? 'devops' : '',
          `<article><h2>Track the work</h2><p>Save only completed skill IDs for this role on this device. Never your résumé, notes or answers. Rebuild the plan and load progress to resume.</p><div id="steps">${path.map((k) => `<label><input type="checkbox" value="${k}"> ${skillBank[k][1]}</label>`).join('')}</div><div class="rowlab">${button('store', 'Save ticks on device')}${button('restore', 'Load ticks')}${button('forget', 'Delete saved ticks')}</div><p id="saved" role="status"></p>${button('rehearse', 'Rehearse my existing evidence')}</article>`,
        );
        const nodes = [...$('steps').querySelectorAll('input')],
          sk = storageKey + '-' + target;
        for (const id of ['store', 'restore', 'forget'])
          $(id).onclick = () => {
            try {
              if (id === 'store')
                localStorage.setItem(
                  sk,
                  JSON.stringify(nodes.filter((n) => n.checked).map((n) => n.value)),
                );
              else if (id === 'restore') {
                const known = JSON.parse(localStorage.getItem(sk) || '[]');
                nodes.forEach((n) => (n.checked = known.includes(n.value)));
              } else {
                localStorage.removeItem(sk);
                nodes.forEach((n) => (n.checked = false));
              }
              $('saved').textContent =
                { store: 'Saved', restore: 'Loaded', forget: 'Deleted' }[id] +
                ' · ' +
                nodes.filter((n) => n.checked).length +
                ' of ' +
                nodes.length +
                ' checked.';
            } catch {
              $('saved').textContent = 'Device storage is unavailable. Download the worksheet instead.';
            }
          };
        $('rehearse').onclick = () => demo('practice', [txt('target'), val('strength'), '', '']);
      },
      () =>
        load({
          hours: 7,
          years: 4,
          strength: 'SQL, Postman and Selenium regression tests',
          gap: 'Containerising my tests with Docker',
          focus: 0,
        }),
    );
    if (carry) {
      $('strength').value = carry.facts.filter(Boolean).join(' · ');
      if (carry.gap) $('gap').value = carry.gap;
    }
  }

  const prompts = [
    [
      /autoscal|k8s|kubernetes|hpa/i,
      'What metric triggered scaling? Why that target and time window?',
      'Pods doubled but database connections are at 98%. What prevents a retry storm?',
      'How would you separate lower latency from simply paying for more replicas?',
      12,
    ],
    [
      /terraform|\biac\b|state file/i,
      'Which state address and object did you change?',
      'The plan replaces storage after a rename. What would you stop and inspect?',
      'What should a fresh plan show after a supported move?',
      13,
    ],
    [
      /agent|\bai\b|\bllm\b/i,
      'Who owned the expected answers and how did you choose failure cases?',
      'The service retries after a timeout. How do you avoid paying twice for the same task?',
      'What happened to cost per accepted outcome after human review?',
      9,
    ],
    [
      /pipeline|deployment|release|\bci\b/i,
      'Which failing case blocked promotion? How did you know it ran on the right revision?',
      'The canary fails after a schema change. Is rollback safe for existing data?',
      'What did you compare with the control to confirm recovery?',
      6,
    ],
    [
      /sql|dashboard|report|data analyst/i,
      'Which ID counted as one record and which rows were excluded?',
      'A late duplicate arrives after the report closes. What do you do?',
      'How could a second analyst independently reproduce the total?',
      11,
    ],
    [
      /azure|cloud|backup|restor/i,
      'Which failure domain did you design for? What was your recovery target?',
      'Your primary region is unavailable. What happens to in-flight writes?',
      'What did the last restore show about actual data loss?',
      7,
    ],
    [
      /test|selenium|automation/i,
      'Which production risk determined your first test?',
      'The pipeline passes but no relevant test ran. How do you detect that?',
      'Show a deliberate defect your test would catch.',
      0,
    ],
    [
      /.*/,
      'Which decision was yours and what did the team decide?',
      'A key dependency goes offline during your change. How do you contain the impact?',
      'Which independent observation could disprove your explanation?',
      8,
    ],
  ];
  function mock(carry) {
    let answers = [],
      asked = [],
      stage = -1;
    bench.innerHTML = `<article id="entry"><h2>One claim. Five follow-ups.</h2><p>I’ve conducted more than 150 technical interviews. This is independent practice, not a hiring assessment. The rubric finds wording to revisit, not a score.</p><div class="rowlab">${button('try', 'Try a worked interview')}${button('blank', 'Start fresh')}</div>${field('claim', 'Paste one claim you can defend', carry ? carry.facts.filter(Boolean).join(' · ') : '', 3, 9000)}<div class="pair">${pick('role', 'Target role', ['DevOps / platform', 'Cloud / architecture', 'Software / QA', 'Operations / analyst', 'First technical role'])}${pick('level', 'Scope', ['Early career', 'Independent contributor', 'Technical lead'])}</div><div id="prior"></div><button id="begin" class="go">Ask me the first question</button></article><div id="round"></div><div id="report"></div>`;
    const reset = () => {
      answers = [];
      asked = [];
      stage = -1;
      $('round').replaceChildren();
      $('report').replaceChildren();
      $('begin').hidden = false;
      $('prior').textContent = '';
    };
    $('entry').oninput = () => {
      reset();
      $('claim').setCustomValidity('');
    };
    $('blank').onclick = () => demo('reset');
    function topic() {
      return prompts.find(([re]) => re.test(val('claim')));
    }
    function question(i) {
      const [, detail, failure, verify] = topic();
      const challenge = [
        'What exact change did you make yourself?',
        'Which simpler option did you reject, and why?',
        'Who owned the risk? When would you reverse your decision?',
      ][ix('level')];
      const role = [
        'What protected the release?',
        'How did this affect recovery or cost?',
        'Which test caught a regression?',
        'Who validated the result?',
        'Which part could a peer repeat?',
      ][ix('role')];
      return [
        (/\b(led|owned|we|responsible)\b/i.test(val('claim'))
          ? 'Separate your decision from the team’s. '
          : '') +
          'What did you personally change? ' +
          role,
        (/\bwe\b/i.test(answers[0] || '') && !/\bi\b/i.test(answers[0])
          ? 'You said “we”. Name your own step first. '
          : '') + detail,
        failure,
        (/\d\s*%|faster|improv|reduc/i.test(val('claim'))
          ? 'What was the baseline and comparison window? '
          : '') + verify,
        challenge,
      ][i];
    }
    const rubric = [
      ['Ownership', /\b(i|my)\b/i, 'Give a first-person action. Name the part someone else owned.'],
      [
        'Mechanism',
        /\d|\b(because|using|via|configured|compared|trigger|tested|based on|threshold)\b/i,
        'Name one input, threshold or rule and explain how it affects the result.',
      ],
      [
        'Failure',
        /\b(stop|pause|revert|rollback|roll back|limit|cap|isolate|reject|recover|disable|defer|queue|restore|throttle|block)\w*\b/i,
        'Name a containment step and a recovery check.',
      ],
      [
        'Verification',
        /\b(baseline|window|log|trace|metric|sample|control|compar|measur|before|replay|verified|record)\w*/i,
        'Point to a record and explain how it tests the claim.',
      ],
      [
        'Decision',
        /\b(because|instead|rather|trade|versus|risk|if|alternative|but|chose)\b/i,
        'State an alternative, its drawback and what would change your decision.',
      ],
    ];
    function finish() {
      const misses = [];
      const review = rubric
        .map(([name, re, tip], i) => {
          const hit = negative.test(answers[i]) ? null : answers[i].match(re);
          if (!hit) misses.push(tip);
          return `<div class="milestone"><small>${i + 1} / ${name}</small><h3>${esc(asked[i])}</h3><blockquote>${esc(answers[i])}</blockquote><p>${hit ? 'Cue found: “' + esc(hit[0]) + '”. Check whether the answer supports it.' : 'No obvious cue. ' + tip}</p></div>`;
        })
        .join('');
      $('round').replaceChildren();
      result(
        misses.length
          ? 'Revise ' + misses.length + ' answers'
          : 'Test the explanation against a counterexample',
        `<h3>${txt('role')} · ${txt('level')}</h3><p>${esc(val('claim'))}</p><p>${misses[0] || 'Ask a colleague to challenge your strongest assumption.'}</p><p>English wording checks only. A cue is not proof. A missed cue does not prove a missing skill.</p>${review}${link(references[topic()[4]], 'Technical reading for this claim')}`,
        /azure/i.test(val('claim')) ? 'azure' : '',
        button('redo', 'Revise answers') +
          '<details><summary>Optional: take a redacted question to an AI coach</summary><p>No connection or automatic transfer. Remove personal and company details before sharing anywhere. Copy this instruction and add one sanitised answer yourself.</p><blockquote>Act as an interviewer. Ask for the weakest unsupported inference in my answer. Contrast it with one alternative explanation. Never add facts or score employability.</blockquote></details>',
      );
      $('redo').onclick = () => {
        stage = 0;
        $('report').replaceChildren();
        draw();
      };
    }
    function draw() {
      asked[stage] = question(stage);
      $('round').innerHTML =
        `<article><small>Round ${stage + 1} of 5 · ${rubric[stage][0]}</small><progress value="${stage + 1}" max="5" aria-label="Interview progress"></progress><h2>${esc(asked[stage])}</h2>${field('response', 'Your answer', answers[stage] || '', 4, 1800)}<div class="rowlab">${stage ? button('back', 'Previous') : ''}<button class="go" id="next">${stage === 4 ? 'Review my answers' : 'Ask the next question'}</button></div></article>`;
      if (stage)
        $('back').onclick = () => {
          answers[stage] = val('response');
          stage--;
          draw();
        };
      $('response').oninput = () => $('response').setCustomValidity('');
      $('next').onclick = () => {
        if (!val('response')) {
          $('response').setCustomValidity('Add your answer or write what you do not know yet.');
          $('response').reportValidity();
          return;
        }
        answers[stage] = val('response');
        if (++stage === 5) finish();
        else draw();
      };
      focusOn($('round'));
    }
    $('begin').onclick = () => {
      if (!val('claim') || negative.test(val('claim'))) {
        $('claim').setCustomValidity(
          'This may qualify your ownership. Enter one action you performed without mixing in unrelated details.',
        );
        $('claim').reportValidity();
        return;
      }
      stage = 0;
      $('begin').hidden = true;
      draw();
    };
    $('try').onclick = () => {
      reset();
      demo('example');
      load({ claim: 'Improved checkout latency with Kubernetes autoscaling.', role: 0, level: 1 });
      answers = [
        'We enabled autoscaling.',
        'I used a queue-depth target because CPU was low while requests waited.',
        'I would cap replicas at the connection budget and throttle intake.',
        'It felt faster.',
        'I chose queue depth instead of CPU because the workers were waiting on I/O.',
      ];
      asked = answers.map((_, i) => question(i));
      $('begin').hidden = true;
      finish();
    };
  }
  const negative =
    /\b(?:no(?! (?:downtime|errors?|outages?|data loss)\b)|not|never|without(?! (?:downtime|errors?|outages?|data loss)\b)|haven['’]t|didn['’]t|don['’]t|hadn['’]t|can['’]t|couldn['’]t|unable|lack(?:s|ed|ing)?|unfamiliar|learning|aspiring|hoping|seeking|interested in|plan to|want to|would like|yet to|coursework only|not yet)\b/i;
  function caution(line) {
    if (negative.test(line)) return 'Negation, intent or uncertainty. Verify separately.';
    if (/\b(we|team|assisted|helped|worked on|responsible for|familiar with|exposed to)\b/i.test(line))
      return 'Team or vague wording. State which decision was yours.';
    if (/\b(led|owned|managed|architected|end.to.end|solely)\b/i.test(line))
      return 'Ownership claim. Name a decision, a constraint and who approved it.';
    if (/%|improved|reduced|saved/i.test(line))
      return 'Outcome claim. Check the baseline, period and measurement source.';
    return 'Check the scope and evidence before using this line.';
  }
  return {
    plan,
    mock,
    negative,
    caution,
    questions: (t) => prompts.find(([re]) => re.test(t)).slice(1, 4),
  };
};
