const $ = selector => document.querySelector(selector);
const menu = $('#menu');
const closeMenu = () => menu.setAttribute('aria-expanded','false');
menu.onclick = () => menu.setAttribute('aria-expanded',menu.getAttribute('aria-expanded') !== 'true');
$('nav').onclick = closeMenu;
document.addEventListener('keydown', e => { if(e.key === 'Escape') closeMenu(); });
$('aside button').onclick = () => $('aside').remove();

const modal = $('dialog');
const form = $('form');
const draft = $('#draft');
document.querySelectorAll('[data-demo]').forEach(button => button.onclick = () => modal.showModal());
$('#close').onclick = () => modal.close();
form.onsubmit = event => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(form));
  const body = `Hello Optimizely AI,\nI'd like to discuss ${data.topic.toLowerCase()} for ${data.company.trim()}.\n\n${data.person.trim()}\n${data.email}`;
  $('pre').textContent = body;
  draft.hidden = false;
  form.hidden = true;
  location.href = 'mailto:hello@optimizelyai.com?subject=Demo%20request&body=' + encodeURIComponent(body);
};
$('#draft button').onclick = () => {
  draft.hidden = true;
  form.hidden = false;
  form.elements.person.focus();
};

function choices(selector, update) {
  const buttons = [...document.querySelectorAll(selector+' button')];
  buttons.forEach((button,index) => button.onclick = () => {
    buttons.forEach(item => item.setAttribute('aria-pressed', item === button));
    update(index);
  });
}
choices('.model', index => $('#example').textContent = index ?
  'Search $0 · Social $0 · Email $120' : 'Search $40 · Social $40 · Email $40');

if ($('#explorer')) {
  const channels = [
    ['All channels',4.82,32,284,12.4,8.2,16.3,64,'Paid search leads with the highest ROAS.'],
    ['Paid search',6.14,24,312,21.5,9.3,18.1,73,'Test a higher cap on high-intent keywords.'],
    ['Social',3.25,41,212,7.3,4.2,8.7,82,'Social has the largest share of new buyers.'],
    ['Email',5.31,18,340,15.2,11.3,19.5,28,'Email leads on lifetime value. Test a win-back offer.']
  ];
  let channel = 0, metric = 0;
  const period = $('#period');
  const metrics = ['ROAS','CAC','LTV'];
  function render() {
    const week = period.selectedIndex;
    const data = channels[channel];
    const format = (n,i) => i ? '$'+Math.round(n) : n.toFixed(2)+'x';
    const values = metrics.map((_,i) => data[i+1]*(week ? [1.08,.94,1.04][i] : 1));
    document.querySelectorAll('.metrics button').forEach((button,i) => {
      button.setAttribute('aria-pressed',i===metric);
      button.innerHTML = metrics[i]+'<strong>'+format(values[i],i)+'</strong><span>'+
        (i===1?'↓ ':'↑ ')+(data[i+4]+week*1.7).toFixed(1)+'%</span>';
    });
    const newShare = data[7]+week*3;
    $('#tip').textContent = data[8];
    $('#breakdown').textContent = 'Sample orders · New buyers '+newShare+'% · Returning buyers '+(100-newShare)+'%';
    const chart = $('#chart');
    chart.setAttribute('aria-label',`Sample ${data[0]} ${metrics[metric]} trend, ${period.value}, current ${format(values[metric],metric)}`);
    const step = Math.ceil(values[metric]*.45);
    let svg = '<defs><linearGradient id="wash" x2="0" y2="1"><stop stop-color="#abff44" stop-opacity=".7"/><stop offset="1" stop-color="#abff44" stop-opacity=".03"/></linearGradient></defs>';
    for(let i=0;i<5;i++){
      const y = 151-i*34;
      svg += `<path d="M43 ${y}H530" stroke="#dbe4dc" stroke-dasharray="4 4"/><text x="0" y="${y+4}">${metric?'$'+i*step:i*step+'x'}</text>`;
    }
    const dates = week ? [25,26,27,28,29,30,31] : [2,7,12,17,22,27,31];
    dates.forEach((date,i) => { if(i%2 === 0) svg += `<text x="${44+i*78}" y="178" text-anchor="middle">Dec ${date}</text>`; });
    const trend = [26,35,32,46,53,43,51,65,57,51,59,76,83,74,78,91,99,87,81,91,108,103,112,124,111,118,113,129,126,139];
    for(const previous of [1,0]){
      const series = week ? trend.filter((_,i)=>i%5===0||i===29) : trend;
      const weights = series.map((v,i)=> 1+(metric===1?-1:1)*
        ((v-78)*(previous ? .004 : .008)+.105*Math.sin(i*1.4+channel*3+metric+week+previous)));
      const mean = weights.reduce((sum,n)=>sum+n,0)/weights.length;
      const change = (data[metric+4]+week*1.7)/100;
      const avg = values[metric]/(previous ? 1+(metric===1?-change:change) : 1);
      const points = weights.map((v,i)=>[43+i*487/(series.length-1),151-34*v*avg/(mean*step)]);
      if(metric===1){
        const width = week ? 22 : 6;
        for(const [x,y] of points) svg += `<rect x="${x-(previous?width:0)}" y="${y}" width="${width}" height="${151-y}" rx="2" fill="${previous?'#9273da':'#14704b'}"/>`;
        continue;
      }
      const line = 'M'+points.map(p=>p.join(',')).join(' L');
      if(previous) svg += `<path d="${line}" stroke="#9273da" stroke-width="2.6" stroke-dasharray="6 6" fill="none"/>`;
      else svg += `<path d="${line}V151H43Z" fill="url(#wash)"/><path d="${line}" fill="none" stroke="#14704b" stroke-width="3.6" stroke-linejoin="round"/><circle cx="530" cy="${points.at(-1)[1]}" r="6" fill="#abff44" stroke="#08251a" stroke-width="2"/>`;
    }
    chart.innerHTML = '<g font-family="Arial" font-size="15" fill="#476253">'+svg+'</g>';
  }
  choices('.panel .tabs',i=>{channel=i;render();});
  choices('.metrics',i=>{metric=i;render();});
  period.onchange = render;
  render();
  $('#cohort').onclick = e => {
    const box = $('#breakdown');
    box.hidden = !box.hidden;
    e.currentTarget.setAttribute('aria-expanded',!box.hidden);
    e.currentTarget.textContent = box.hidden ? 'View cohorts ↗' : 'Hide cohorts ↑';
  };
  const cash = n => '$'+Math.round(n).toLocaleString('en-US');
  function calculate(){
    const spend = +$('#budget').value, multiple = +$('#multiple').value;
    $('#money').value = cash(spend);
    $('#ratio').value = multiple.toFixed(1)+'x';
    $('#revenue').textContent = cash(spend*multiple);
    $('#roi').textContent = Math.round(60*multiple-100)+'%';
  }
  $('#budget').oninput = $('#multiple').oninput = calculate;
  calculate();
  function price(annual){
    document.querySelectorAll('[data-price]').forEach(el=>{
      el.textContent = cash(el.dataset.price*(annual ? .8 : 1));
      el.nextElementSibling.textContent = annual ? cash(el.dataset.price*9.6)+' billed annually' : 'Billed monthly';
    });
  }
  choices('.billing',price);
  price(false);
}
