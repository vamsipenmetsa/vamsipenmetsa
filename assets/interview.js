'use strict';
const $=id=>document.getElementById(id), fields=[['Target role','Use the title from the posting.','Operations Analyst',80],
['One requirement','A short skill or responsibility, not the full job description.','weekly reporting',105],
['What was going wrong?','One sentence about the problem or constraint.','Reopened cases were counted twice.',215],
['What did you personally do?','Start with a past-tense verb. Name the work, not just the tool.','Checked case IDs against the original export and added a duplicate check',225],
['What changed?','Give an observable result. Use a complete sentence. Use a complete sentence. A number is optional.','The next report counted each case once.',175],
['How do you know?','Use a full sentence naming the source or check. No confidential data.','I matched the totals to the case register.',175],
['What did you choose, and why?','Optional. Name an alternative or a limit you kept.','I kept manual review for cases without an ID.',170]], examples=[[],
['Customer Support Specialist','handling escalations','Customers had to repeat the same details after a transfer','Added a short handover note with the issue, checks and next action','The next agent continued the case without asking for the order number again','I read the transfer transcript and the next agent’s first reply','I kept payment details out of the note because the next agent did not need them'],
['Software Engineer','release reliability','A passing test suite missed a refund exactly at the allowed limit','Added a test for the exact refund limit and fixed the comparison','Valid refunds at the limit passed while larger refunds still required approval','I ran the boundary test before and after the fix and checked the approval event','I tested just below, at and above the limit instead of adding another routine case'],
['Operations Analyst','weekly reporting','An AI summary counted reopened cases as new ones','Checked case IDs against the original export and added a duplicate check','The next report counted each case once','I matched the totals to the case register','I kept manual review for cases without an ID'],
['Marketing Coordinator','campaign measurement','Our weekly report counted repeat clicks as new leads','Matched campaign submissions to distinct signups and separated repeat visits','The team could compare signups by channel without counting the same person twice','I reconciled the weekly total with the signup list','I kept clicks as a separate measure of interest'],
['Junior Business Analyst','requirements gathering','Our student project had two conflicting definitions of attendance','Interviewed the event organisers and separated registration from check-in','The final dashboard showed registrations and actual attendance separately','I tested a registration with no check-in and confirmed it stayed out of attendance','I showed both measures because they answered different planning questions'],
['Finance Analyst','invoice reconciliation','A vendor statement included two invoices with the same amount','Matched invoice numbers and dates against the purchase register','Two distinct invoices stayed in the ledger instead of one being removed','I checked the references against both approved orders','I flagged matching references for review instead of rejecting matching amounts'],
['Recruiting Coordinator','interview scheduling','Calendar invites showed a different time from the confirmation email','Standardised time zones in the booking template and tested calendar invites','The invite and confirmation showed the same local interview time','I compared both messages in two calendar time zones','I kept the time zone visible so candidates could check it before confirming'],
['Data Analyst','data quality checks','One customer could appear in several regional exports','Grouped records by customer ID and isolated rows with missing IDs','The report separated unique customers from unverified records','I traced a repeated ID across two files and checked its final count','I left missing IDs unresolved instead of treating them as one customer']];

let tab=0,mode=0,changed=false,drafts=[],questions=[],complete=false,requested=0;
const el=(name,txt)=>{const node=document.createElement(name);
node.textContent=txt;
return node};
const inputs=fields.map(([title,hint,placeholder,max],i)=>{let l=el('label',(i+1)+'. '+title);
l.append(el('small',hint));
let a=el(i<2?'input':'textarea','');
a.placeholder=placeholder;
a.maxLength=max;
a.autocomplete='off';
a.spellcheck=false;
a.spellcheck=false;
a.id='answer'+i;
l.htmlFor=a.id;
a.oninput=()=>{changed=true;
render()};
l.append(a);
$('fields').append(l);
return a});
const plain=s=>s.trim().replace(/\s+/g,' ').replace(/[.!。]+$/,'');
const cap=s=>s.slice(0,1).toUpperCase()+s.slice(1);
const choices=[...$('tabs').children];
const list=(node,items)=>node.replaceChildren(...items.map(s=>el('li',s)));

function render(){let v=inputs.map(a=>plain(a.value));
let [job,need,issue,action,outcome,proof,choice]=v;
let missing=fields.slice(0,6).filter((f,i)=>!v[i]);
complete=!missing.length;
let tips=[];
let verb=action.replace(/^(?:I|i)\s+/,'');
if(!verb||/^(we|our team|the team|helped|assisted|worked (on|with)|responsible for|managed to)\b/i.test(verb))tips.push('Name your part. Replace “we” or “helped” with the specific action you took.');
if(/^(we|our team|the team|responsible for)\b/i.test(verb)||!verb)complete=false;
if(/\d/.test(outcome))tips.push('For each number, check the baseline, time period and source. Avoid claiming the whole team’s result.');
if(outcome&&proof&&outcome.toLowerCase()===proof.toLowerCase()){complete=false;
tips.push('The result and the evidence are identical. Name a record or test someone could check.')}if(/\b(improved|better|faster|efficient|significantly|streamlined)\b/i.test(outcome)&&!/[0-9]/.test(outcome))tips.push('Replace “better” with what a person could see or do afterward.');
const ai=/\b(ai|copilot|chatgpt|claude|llm|agentic)\b/i.test(v.join(' '));
let words=need.toLowerCase().match(/[\p{L}\d+#]{4,}/gu)||[];
if(need&&action&&words.length&&!words.some(w=>(action+' '+outcome).toLowerCase().includes(w)))tips.push('Read the requirement beside your example. Does it really demonstrate that skill? Do not add keywords without evidence.');
if(ai)tips.push('Separate what the tool suggested from what you personally checked or changed.');
if(!choice&&complete)tips.push('For a stronger interview answer, add one alternative you considered.');
if(!tips.length)tips.push('Read your answer out loud. Could a teammate confirm each claim?');
$('state').textContent=mode&&!changed?'Fictional example':mode?'Edited example · verify facts':`${6-missing.length}/6 core fields`;

let own=verb?(/^(I |i )/.test(action)?'I '+verb:'I '+(/^[A-Z][A-Z0-9]/.test(verb)?verb:verb[0].toLowerCase()+verb.slice(1))):'[your part]';
let short=cap(verb||'[your action]')+'. '+cap(outcome||'[observable result]')+'.';
drafts=[cap(need||'[job requirement]')+': '+short,'Hi, I’m interested in the '+(job||'[role]')+' position. The posting mentions '+(need||'[requirement]')+'. '+own+'. '+cap(outcome||'[result]')+'. Is this the kind of work the team needs help with right now?',cap(issue||'[problem]')+'. '+own+'. '+(choice?cap(choice)+'. ':'')+cap(outcome||'[result]')+'. '+cap(proof||'[how you checked]')+'.'];
questions=[ai?'What did the tool get wrong, and what did you do before trusting the result?':'Which part did you personally own, and which part belonged to others?',/\d/.test(outcome)?'How did you calculate that result? Give the baseline, denominator and period.':`What evidence would you show if I questioned “${outcome||'the result'}”?`,choice?'What would make you reverse that decision?':`What alternative did you reject, and what risk did you accept?`];
const topicTests=[[/refund|boundary|threshold/i,'What should happen exactly at the limit, and what did you test on either side?'],
[/report|dashboard|signup|reconcil|duplicate|invoice/i,'What would happen to your result if one record appeared twice?'],
[/schedule|calendar|time zone/i,'How did you check the time seen by the other person?'],
[/handover|transfer|escalat/i,'How did you check that the next person could act without asking again?'],
[/student|project|internship/i,'Who used the work, and which decision did they change?']];
let match=topicTests.find(row=>row[0].test(v.join(' ')));
if(match)questions.push(match[1]);
list($('questions'),questions);
$('coach').replaceChildren(el('b',missing.length?'Still needed: '+missing.map(f=>f[0]).join(' · '):'Interviewer check'));
let ul=el('ul','');
list(ul,tips);
$('coach').append(ul);
$('out').textContent=drafts[tab];
$('count').textContent=drafts[tab].length+' characters';
$('manual').hidden=true;
$('manual').value='';
$('printArea').replaceChildren();
$('status').textContent='';
choices.forEach((b,i)=>b.setAttribute('aria-pressed',i===tab));
for(let k of ['copy','save','print'])$(k).disabled=!complete;
if(!complete&&!missing.length)$('status').textContent='Resolve the ownership or evidence issue before exporting.'}
function jump(id){$(id).scrollIntoView({block:'start'})}function load(n,go=true){mode=n;
changed=false;
tab=0;
inputs.forEach((a,i)=>a.value=examples[n][i]||'');
$('examples').selectedIndex=n;
render();
if(go)jump(n?'answers':'start')}
function ask(n){if(changed&&inputs.some(a=>a.value.trim())){requested=n;
$('examples').selectedIndex=mode;
$('confirm').showModal()}else load(n)}$('replace').onclick=()=>{$('confirm').close();
load(requested)};
$('cancel').onclick=()=>$('confirm').close();
$('examples').onchange=e=>ask(e.target.selectedIndex);
$('clear').onclick=()=>ask(0);
$('own').onclick=()=>mode?ask(0):jump('start');
$('demo').onclick=()=>ask(3);
$('see').onclick=()=>{render();
if(!complete){let a=inputs.slice(0,6).find(a=>!plain(a.value));
if(a){a.focus();
$('status').textContent='Complete the highlighted field.';
return}}jump('answers')};
choices.forEach((e,i)=>e.onclick=()=>{tab=i;
render()});
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText(drafts[tab]);
$('status').textContent='Draft copied.'}catch{let m=$('manual');
m.value=drafts[tab];
m.hidden=false;
m.focus();
m.select();
$('status').textContent='Select and copy the highlighted text.'}};

function pack(){return [[mode?'Practice example · verify every detail':'Your job application notes',inputs[0].value],...drafts.map((t,i)=>[choices[i].textContent,t]),['Follow-up questions',questions.map((s,i)=>(i+1)+'. '+s).join('\n')]]}function download(blob,name){let url=URL.createObjectURL(blob),a=document.createElement('a');
a.href=url;
a.download=name;
document.body.append(a);
a.click();
a.remove();
setTimeout(()=>URL.revokeObjectURL(url),30000)}$('save').onclick=()=>download(new Blob([pack().map(([h,t])=>h+'\n'+t).join('\n\n')],{type:'text/plain;charset=utf-8'}),'My-interview-notes.txt');
$('print').onclick=()=>{let box=$('printArea');
box.replaceChildren();
for(let [h,t] of pack()){let n=el('article','');
n.append(el('h2',h),el('p',t));
box.append(n)}window.print()};
load(0,false);
