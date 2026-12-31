'use strict';
const number = n => n.toLocaleString('en-US',{maximumFractionDigits:6});
function calculator(id, rows, calculate) {
  const section = document.getElementById(id), output = section.querySelector('[role=status]');
  const fields = rows.map(([text, initial, min, max, step]) => {
    const label = document.createElement('label'), input = document.createElement('input');
    label.textContent = text;
    Object.assign(input,{type:'number', value:initial, min, max, step, required:true, inputMode:step===1?'numeric':'decimal'});
    label.append(input); section.querySelector('.vp-inputs').append(label);
    input.addEventListener('input', refresh);
    return input;
  });
  function refresh() {
    const bad = fields.findIndex(f => !f.validity.valid);
    const lines = bad<0 ? calculate(...fields.map(f=>f.valueAsNumber)) : ['Check '+rows[bad][0].toLowerCase(),`Enter ${rows[bad][4]===1?'a whole number':'a number'} from ${rows[bad][2]} to ${rows[bad][3]}.`];
    output.replaceChildren(...lines.map((line,i)=>{
      const p = document.createElement(i?'p':'strong');p.textContent=line;return p;
    }));
  }
  section.querySelector('button').onclick=()=>{fields.forEach((f,i)=>f.value=rows[i][1]);refresh()};
  refresh();
}
calculator('cost',[
  ['Total model calls',1200,1,1e9,1],['Successful tasks',800,1,1e9,1],
  ['Input tokens / call',2000,0,1e8,1],['Output tokens / call',500,0,1e8,1],
  ['Input USD / million',2,0,1e5,'any'],['Output USD / million',8,0,1e5,'any']
],(calls,done,input,output,inRate,outRate)=>{
  const spend = calls*(input*inRate+output*outRate)/1e6;
  const usd = n=> n>0 && n<0.000001?'under $0.000001':'$'+number(n);
  return [usd(spend/done)+' per success',`${usd(spend)} total · ${usd(spend/calls)} per call`,`${number(calls)} calls ÷ ${number(done)} successes = ${number(calls/done)} calls per successful task.`, 'Cost per task includes unsuccessful calls. Use the same time window for both counts.'];
});
calculator('uptime',[
  ['Availability target (%)',99.9,0,100,0.0001],['Window (days)',30,1,366,1],
  ['Outage so far (min)',25,0,527040,0.01],['Planned outage (min)',20,0,527040,0.01]
],(target,days,used,planned)=>{
  const minutes=days*1440;
  if(used+planned>minutes)return ['Check the window','Combined outage time exceeds the selected window.'];
  const allowed=minutes*(1000000-Math.round(target*10000))/1000000;
  const left=+(allowed-used-planned).toFixed(8);
  return [`${number(Math.abs(left))} min ${left<0?'over budget':'left'}`,`${number(allowed)} min allowed − ${number(used)} used − ${number(planned)} planned.`,left<0?(used>allowed?'The budget is already exhausted. Review reliability before adding downtime.':`Shorten the outage to ${number(allowed-used)} minutes or less, or use a rollout without downtime.`):left===0?'The release uses all remaining time. Leave room for an unexpected incident.':'The planned outage fits. Keep a margin for rollback and unplanned incidents.'];
});
