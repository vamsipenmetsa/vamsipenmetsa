// Optional enhancements. The question and worked solution remain in the HTML.
const scenarios = {
  agents: [
    ['Retry with a new key', 'That could pay twice. The original refund may have succeeded even though its reply never arrived.'],
    ['Check the original refund', 'Right. If it already succeeded, return that result. If the status is uncertain, check the provider’s retry rules.'],
    ['Mark the refund as failed', 'A timeout means the outcome is unknown. A failed response and a failed refund are different things.']
  ],
  review: [
    ['Approve because the tests pass', 'The tests may repeat the author’s assumptions. The ticket gives no exact limits.'],
    ['Reject all day 30 returns', 'That invents a rule. A calendar month and 30 days can produce different decisions.'],
    ['Ask for both cutoffs', 'Right. Ask the owner to specify the amount, the time period and whether each limit counts. Then write separate tests.']
  ],
  tools: [
    ['Send only the successful result', 'The other tool call still needs a matching result, even when it fails.'],
    ['Send both results with their IDs', 'Right. Keep both results together and mark the failed call as an error.'],
    ['Repeat both calls', 'That repeats successful work. Report both outcomes before deciding whether to retry.']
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
    for (const [label,reason] of scenarios[key]) {
      const option = document.createElement('button');
      option.type = 'button';
      option.textContent = label;
      option.setAttribute('aria-pressed','false');
      option.onclick = () => {
        for (const other of panel.querySelectorAll('button')) other.setAttribute('aria-pressed',String(other === option));
        feedback.textContent = reason;
      };
      panel.append(option);
    }
  }
  panel.append(feedback);
  solution.before(panel);
}
