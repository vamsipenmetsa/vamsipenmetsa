// Optional enhancements. The question and worked solution remain in the HTML.
const scenarios = {
  agents: [
    ['A. In the system prompt', 'A prompt asks the model to follow a rule. It cannot block a refund.'],
    ["B. In the refund tool's code, with escalation above the limit", 'Limits that matter are code, not guidance.', true],
    ['C. In CLAUDE.md', 'Project instructions cannot block a payment. The tool must check the amount.'],
    ['D. In few-shot examples', 'Examples show the model what to do. They cannot enforce an approval limit.']
  ],
  review: [
    ['Approve because the tests pass', 'The tests may repeat the author’s assumptions. The ticket gives no exact limits.'],
    ['Reject all day 30 returns', 'That invents a rule. A calendar month and 30 days can produce different decisions.'],
    ['Ask for both cutoffs', 'Ask the owner to specify the amount, the time period and whether each limit counts. Then write separate tests.', true]
  ],
  tools: [
    ['A. Crash the loop', 'Stopping immediately gives the model no opportunity to recover.'],
    ['B. Return a tool_result with is_error: true and an actionable message', 'The model can often recover when told what failed.', true],
    ['C. Retry the same call forever', 'Repeating the same failure can exhaust the budget.'],
    ['D. Remove the tool', 'One exception does not mean the tool is unusable.']
  ]
};
for (const block of document.querySelectorAll('article[id],section[data-demo]')) {
  const key = block.dataset.demo || block.id;
  const solution = block.querySelector('details');
  if (!solution || !(Object.hasOwn(scenarios,key) || key === 'limits')) continue;
  const panel = document.createElement('div');
  panel.className = 'practice';
  panel.setAttribute('role','group');
  panel.setAttribute('aria-label',key === 'limits' ? 'Test the return policy' : 'Choose a response');
  const feedback = document.createElement('output');
  feedback.setAttribute('aria-live','polite');
  if (key === 'limits') {
    panel.innerHTML = `<div class="limits"><label>Return amount<select><option value="4999">$49.99</option><option value="5000" selected>$50.00</option><option value="5001">$50.01</option></select></label><label>Return day<select><option>29</option><option selected>30</option><option>31</option></select></label></div>`;
    const [price,day] = panel.querySelectorAll('select');
    function run() {
      const c = Number(price.value), d = Number(day.value);
      const expected = c <= 5000 && d <= 30;
      const actual = c < 5000 && d < 30;
      const result = ok => ok ? 'Approve' : 'Manual review';
      feedback.style.background = expected === actual ? '#e8f6f2' : '#fff0df';
      const reason = expected === actual
        ? expected ? 'Both approve. Keep day 29 and raise the amount to $50.' : 'Both require review. An out-of-range value can hide the other bug. Try $49.99 on day 30.'
        : c === 5000 && d === 30 ? 'Mismatch: both comparisons fail. Keep $50 and select day 29 to isolate the price.' : c === 5000 ? 'Price bug: the patch excludes exactly $50. Now try $49.99 on day 30.' : 'Date bug: the patch excludes day 30. Try $50 on day 29 to isolate the price.';
      feedback.textContent = `Policy: ${result(expected)} · Patch: ${result(actual)}. ${reason}`;
    }
    panel.onchange = run;
    run();
  } else {
    for (const [label,reason,correct] of scenarios[key]) {
      const option = document.createElement('button');
      option.type = 'button';
      option.textContent = label;
      option.setAttribute('aria-pressed','false');
      option.onclick = () => {
        for (const other of panel.querySelectorAll('button')) other.setAttribute('aria-pressed',String(other === option));
        feedback.style.background = correct ? '#e8f6f2' : '#fff0df';
        feedback.style.color = correct ? '#12493f' : '#722e04';
        feedback.textContent = (correct ? 'Correct. ' : 'Not quite. ') + reason;
      };
      panel.append(option);
    }
  }
  panel.append(feedback);
  solution.before(panel);
}
