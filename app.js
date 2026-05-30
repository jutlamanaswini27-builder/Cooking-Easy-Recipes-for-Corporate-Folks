/* Main app: quiz flow, plan rendering, weight tracker, grocery view, recipe filter.
   All state persists to localStorage so the user can come back.
*/

const STORAGE_KEYS = {
  answers: 'ce_answers_v1',
  result: 'ce_result_v1',
  weights: 'ce_weights_v1'
};

const QUIZ_STEPS = [
  {
    key: 'gender',
    title: 'First, what\'s your gender?',
    sub: 'Used only for calorie & macro maths.',
    type: 'choice',
    options: [
      { value: 'female', label: 'Female', emoji: '👩' },
      { value: 'male', label: 'Male', emoji: '👨' },
      { value: 'other', label: 'Prefer not to say', emoji: '🌿' }
    ]
  },
  {
    key: 'body',
    title: 'Your height, weight & age',
    sub: 'No judgement — just for the maths.',
    type: 'fields',
    fields: [
      { key: 'ftHeight', label: 'Height (ft)', type: 'number', placeholder: '5', min: 3, max: 8 },
      { key: 'inchHeight', label: 'Height (in)', type: 'number', placeholder: '3', min: 0, max: 11 },
      { key: 'weight', label: 'Weight (kg)', type: 'number', placeholder: '67', min: 30, max: 200 },
      { key: 'age', label: 'Age', type: 'number', placeholder: '28', min: 16, max: 80 }
    ]
  },
  {
    key: 'activity',
    title: 'How active is your week?',
    sub: 'Be honest. Most desk jobs = sedentary even with one yoga class.',
    type: 'choice',
    options: [
      { value: 'sedentary', label: 'Sedentary', emoji: '🪑', sub: 'Desk all day, no workouts' },
      { value: 'light',     label: 'Lightly active', emoji: '🚶', sub: '1-2 workouts / walks' },
      { value: 'moderate',  label: 'Moderately active', emoji: '🏃', sub: '3-4 workouts a week' },
      { value: 'active',    label: 'Very active', emoji: '🏋️', sub: '5-6 workouts, on feet a lot' }
    ]
  },
  {
    key: 'goal',
    title: 'What are you hoping for?',
    sub: 'Pick the one that matters most right now.',
    type: 'choice',
    options: [
      { value: 'loss',      label: 'Weight loss', emoji: '⬇️', sub: 'Drop fat, look leaner' },
      { value: 'mild_loss', label: 'Stay lean & feel light', emoji: '🌿', sub: 'Small cut, mostly maintain' },
      { value: 'maintain',  label: 'Maintain & eat better', emoji: '⚖️', sub: 'Build sustainable habits' },
      { value: 'gain',      label: 'Lean muscle gain', emoji: '⬆️', sub: 'Add weight, focus on protein' }
    ]
  },
  {
    key: 'timeline',
    title: 'In how many weeks? How many kg?',
    sub: 'Not sure? Skip — we\'ll suggest a realistic target.',
    type: 'fields',
    fields: [
      { key: 'timelineKg',    label: 'Target change (kg)', type: 'number', placeholder: 'e.g. 5', min: 0, max: 30 },
      { key: 'timelineWeeks', label: 'In how many weeks?', type: 'number', placeholder: 'e.g. 12', min: 2, max: 52 }
    ],
    optional: true,
    hint: ''
  },
  {
    key: 'dietPref',
    title: 'Veg or non-veg?',
    sub: 'We\'ll filter every recipe accordingly.',
    type: 'choice',
    options: [
      { value: 'veg',    label: 'Vegetarian', emoji: '🥬', sub: 'Eggs okay below if you tick non-veg' },
      { value: 'nonveg', label: 'Non-veg (incl. eggs, fish, chicken)', emoji: '🍗', sub: 'We\'ll mix both' }
    ]
  },
  {
    key: 'review',
    title: 'Ready?',
    sub: 'We\'ll generate your personalised plan in 1 click.',
    type: 'review'
  }
];

// ---------- state ----------
const state = {
  step: 0,
  answers: loadJSON(STORAGE_KEYS.answers) || {},
  result: loadJSON(STORAGE_KEYS.result) || null,
  weights: loadJSON(STORAGE_KEYS.weights) || [],
  groceryView: 'weekly',
  recipeFilter: 'all'
};

function loadJSON(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }
function saveJSON(k, v) { localStorage.setItem(k, JSON.stringify(v)); }
function $(sel, root = document) { return root.querySelector(sel); }
function $$(sel, root = document) { return Array.from(root.querySelectorAll(sel)); }

// ---------- initial landing ----------
document.addEventListener('DOMContentLoaded', () => {
  renderPreviewRecipes();
  $('#startCta').addEventListener('click', startQuiz);
  $('#heroStart').addEventListener('click', startQuiz);
  $('#quizBack').addEventListener('click', quizBack);
  $('#retakeBtn').addEventListener('click', retake);
  $$('.plan-tab').forEach(t => t.addEventListener('click', () => switchTab(t.dataset.tab)));

  // Smooth scroll
  $$('[data-nav]').forEach(a => a.addEventListener('click', e => {
    e.preventDefault();
    const sec = document.querySelector(a.getAttribute('href'));
    if (sec) sec.scrollIntoView({ behavior: 'smooth' });
  }));

  // If user already has a plan, jump them straight to it
  if (state.result) showPlan();
});

function renderPreviewRecipes() {
  const grid = $('#recipePreviewGrid');
  const pick = [...RECIPES].sort(() => Math.random() - 0.5).slice(0, 8);
  grid.innerHTML = pick.map(r => `
    <div class="recipe-card">
      <div class="recipe-emoji">${r.emoji}</div>
      <h3>${r.name}</h3>
      <div class="recipe-meta">
        <span class="tag ${r.diet}">${r.diet === 'veg' ? 'Veg' : 'Non-veg'}</span>
        <span class="tag">${r.time} min</span>
        <span class="tag">${r.macros.kcal} kcal</span>
        <span class="tag">${r.macros.p}g protein</span>
      </div>
      <p>${r.blurb}</p>
      <div class="recipe-source">${r.source}</div>
    </div>
  `).join('');
}

// ---------- quiz flow ----------
function startQuiz() {
  $('#landing').classList.add('hidden');
  document.querySelectorAll('.section').forEach(s => s.classList.add('hidden'));
  $('#quiz').classList.remove('hidden');
  state.step = 0;
  renderQuizStep();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function quizBack() {
  if (state.step === 0) {
    $('#quiz').classList.add('hidden');
    $('#landing').classList.remove('hidden');
    document.querySelectorAll('.section').forEach(s => s.classList.remove('hidden'));
    return;
  }
  state.step--;
  renderQuizStep();
}

function renderQuizStep() {
  const step = QUIZ_STEPS[state.step];
  const total = QUIZ_STEPS.length;
  $('#progressBar').style.width = ((state.step + 1) / total * 100) + '%';
  $('#stepLabel').textContent = `Step ${state.step + 1} of ${total}`;
  const body = $('#quizBody');

  if (step.type === 'choice') {
    body.innerHTML = `
      <h2>${step.title}</h2>
      <p class="sub">${step.sub}</p>
      <div class="q-options ${step.options.length === 2 ? 'cols-2' : ''}">
        ${step.options.map(o => `
          <button class="q-option ${state.answers[step.key] === o.value ? 'selected' : ''}" data-val="${o.value}">
            ${o.emoji ? `<span class="opt-emoji">${o.emoji}</span>` : ''}
            <span>
              <strong>${o.label}</strong>
              ${o.sub ? `<small style="display:block;color:var(--muted);font-weight:400;font-size:0.85rem;margin-top:2px;">${o.sub}</small>` : ''}
            </span>
          </button>`).join('')}
      </div>
      <div class="q-actions"></div>`;
    $$('.q-option', body).forEach(btn => {
      btn.addEventListener('click', () => {
        state.answers[step.key] = btn.dataset.val;
        saveJSON(STORAGE_KEYS.answers, state.answers);
        next();
      });
    });
  } else if (step.type === 'fields') {
    // Render input fields
    const cur = state.answers;
    const isBody = step.key === 'body';
    body.innerHTML = `
      <h2>${step.title}</h2>
      <p class="sub">${step.sub}</p>
      ${step.key === 'timeline' ? renderTimelineHint() : ''}
      <div class="q-fields">
        ${isBody
          ? `<div class="q-row-2">
              <div><label>Height (ft)</label><input type="number" data-key="ftHeight" placeholder="5" min="3" max="8" value="${cur.ftHeight || ''}"/></div>
              <div><label>Height (in)</label><input type="number" data-key="inchHeight" placeholder="3" min="0" max="11" value="${cur.inchHeight ?? ''}"/></div>
            </div>
            <div class="q-row-2">
              <div><label>Weight (kg)</label><input type="number" data-key="weight" placeholder="67" min="30" max="200" value="${cur.weight || ''}"/></div>
              <div><label>Age</label><input type="number" data-key="age" placeholder="28" min="16" max="80" value="${cur.age || ''}"/></div>
            </div>`
          : step.fields.map(f => `
              <div>
                <label>${f.label}${step.optional ? ' (optional)' : ''}</label>
                <input type="${f.type}" data-key="${f.key}" placeholder="${f.placeholder}" min="${f.min}" max="${f.max}" value="${cur[f.key] || ''}"/>
              </div>`).join('')
        }
      </div>
      <div class="q-actions">
        ${step.optional ? '<button class="btn btn-ghost" id="skipBtn">Skip — suggest one</button>' : ''}
        <button class="btn btn-primary" id="nextBtn">Continue →</button>
      </div>`;

    const validateNext = () => {
      const fields = $$('input[data-key]', body);
      const vals = {};
      fields.forEach(i => { vals[i.dataset.key] = i.value ? +i.value : null; });
      Object.assign(state.answers, vals);
      saveJSON(STORAGE_KEYS.answers, state.answers);
      if (!step.optional) {
        for (const f of fields) {
          if (!f.value) { f.focus(); f.style.borderColor = 'var(--warning)'; return; }
        }
      }
      next();
    };
    $('#nextBtn', body).addEventListener('click', validateNext);
    if (step.optional) $('#skipBtn', body).addEventListener('click', () => {
      state.answers.timelineKg = null;
      state.answers.timelineWeeks = null;
      saveJSON(STORAGE_KEYS.answers, state.answers);
      next();
    });

  } else if (step.type === 'review') {
    const a = state.answers;
    const suggested = realisticTimeline({ weight: a.weight || 65, goal: a.goal });
    const hasTimeline = a.timelineKg && a.timelineWeeks;
    body.innerHTML = `
      <h2>${step.title}</h2>
      <p class="sub">${step.sub}</p>
      <div class="q-hint">
        <strong>Quick recap</strong><br>
        ${a.gender || '—'} · ${a.ftHeight || '?'}'${a.inchHeight ?? '?'}" · ${a.weight || '?'} kg · ${a.age || '?'} yrs<br>
        Activity: ${ACTIVITY[a.activity]?.label || '—'}<br>
        Goal: <strong>${goalLabel(a.goal)}</strong>${a.goal === 'loss' || a.goal === 'gain' ? ` — ${hasTimeline ? `${a.timelineKg} kg in ${a.timelineWeeks} weeks` : `we'll target ~${suggested.kg} kg in ${suggested.weeks} weeks`}` : ''}<br>
        Diet: ${a.dietPref === 'nonveg' ? 'Non-veg (mix)' : 'Vegetarian'}
      </div>
      <div class="q-actions">
        <button class="btn btn-primary btn-lg" id="generateBtn">Generate my plan 🌿</button>
      </div>`;
    $('#generateBtn', body).addEventListener('click', generatePlan);
  }
}

function renderTimelineHint() {
  const a = state.answers;
  if (a.goal === 'maintain') return '<div class="q-hint">You\'re on maintain — you can skip this.</div>';
  const sugg = realisticTimeline({ weight: a.weight || 65, goal: a.goal });
  const action = a.goal === 'gain' ? 'gain' : 'lose';
  return `<div class="q-hint">💡 Healthy ${action} rate is around <strong>${sugg.rate} kg / week</strong>. For you, ~<strong>${sugg.kg} kg in ${sugg.weeks} weeks</strong> is realistic. Skip below if you'd like us to use that.</div>`;
}

function goalLabel(g) {
  return {
    loss: 'Weight loss',
    mild_loss: 'Stay lean',
    maintain: 'Maintain',
    gain: 'Lean muscle gain'
  }[g] || g;
}

function next() {
  if (state.step < QUIZ_STEPS.length - 1) {
    state.step++;
    renderQuizStep();
  }
}

// ---------- plan generation & rendering ----------
function generatePlan() {
  const a = state.answers;
  // Fill defaults
  if (!a.gender) a.gender = 'female';
  if (!a.activity) a.activity = 'sedentary';
  if (!a.goal) a.goal = 'maintain';
  if (!a.dietPref) a.dietPref = 'veg';
  if (!a.timelineKg || !a.timelineWeeks) {
    const sugg = realisticTimeline({ weight: a.weight || 65, goal: a.goal });
    a.timelineKg = sugg.kg;
    a.timelineWeeks = sugg.weeks;
  }
  saveJSON(STORAGE_KEYS.answers, a);

  const res = buildPlan(a);
  res.grocery = buildGrocery(res, a.dietPref);
  res.tips = tipsFor(a.goal);
  state.result = res;
  saveJSON(STORAGE_KEYS.result, res);
  showPlan();
}

function showPlan() {
  $('#quiz').classList.add('hidden');
  $('#landing').classList.add('hidden');
  document.querySelectorAll('.section').forEach(s => s.classList.add('hidden'));
  $('#plan').classList.remove('hidden');
  renderPlanSidebar();
  renderOverview();
  renderDiet();
  renderRecipesTab();
  renderTips();
  renderTracker();
  renderGrocery();
  switchTab('overview');
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function switchTab(tab) {
  $$('.plan-tab').forEach(t => t.classList.toggle('active', t.dataset.tab === tab));
  $$('.tab-pane').forEach(p => p.classList.toggle('active', p.id === `tab-${tab}`));
}

function retake() {
  if (!confirm('Retake the test? Your weight log will be kept.')) return;
  localStorage.removeItem(STORAGE_KEYS.answers);
  localStorage.removeItem(STORAGE_KEYS.result);
  state.answers = {};
  state.result = null;
  state.step = 0;
  $('#plan').classList.add('hidden');
  $('#landing').classList.remove('hidden');
  document.querySelectorAll('.section').forEach(s => s.classList.remove('hidden'));
  startQuiz();
}

function renderPlanSidebar() {
  const r = state.result;
  const a = r.inputs;
  $('#planSummary').innerHTML = `
    <h4>Daily calories</h4>
    <div class="big">${r.calories}<span style="font-size:1rem;color:var(--muted);"> kcal</span></div>
    <div class="small">${goalLabel(a.goal)} · ${ACTIVITY[a.activity].label}</div>
    <hr>
    <div class="row"><span>Protein</span><strong>${r.macros.p} g</strong></div>
    <div class="row"><span>Carbs</span><strong>${r.macros.c} g</strong></div>
    <div class="row"><span>Fats</span><strong>${r.macros.f} g</strong></div>
    <hr>
    <div class="row"><span>BMR</span><strong>${r.bmr} kcal</strong></div>
    <div class="row"><span>TDEE</span><strong>${r.tdee} kcal</strong></div>
  `;
}

function renderOverview() {
  const r = state.result;
  const a = r.inputs;
  const tl = r.timeline;
  const start = a.weight;
  const direction = a.goal === 'gain' ? 'gain' : (a.goal === 'maintain' ? 'maintain' : 'lose');
  const targetWeight = direction === 'maintain' ? start : (direction === 'lose' ? start - tl.kg : start + tl.kg);

  $('#tab-overview').innerHTML = `
    <h2 style="margin-bottom: 6px;">Your plan, in a glance</h2>
    <p class="muted">Generated from your inputs — calorie maths uses the Mifflin-St Jeor equation.</p>

    <div class="kpi-row">
      <div class="kpi"><h5>Start weight</h5><div class="v">${start}<span class="u">kg</span></div></div>
      <div class="kpi"><h5>Target</h5><div class="v">${targetWeight.toFixed(1)}<span class="u">kg</span></div></div>
      <div class="kpi"><h5>Timeline</h5><div class="v">${tl.weeks}<span class="u">wks</span></div></div>
      <div class="kpi"><h5>Rate</h5><div class="v">${tl.rate}<span class="u">kg/wk</span></div></div>
    </div>

    <div class="tracker-card">
      <h3 style="margin-bottom: 8px;">What you'll see in each tab</h3>
      <ul style="color: var(--ink-soft); padding-left: 18px; line-height: 1.9;">
        <li><strong>Diet chart</strong> — 7-day rotating meal plan, time-stamped, with macros per meal.</li>
        <li><strong>Recipes</strong> — the cook-along details for every dish in your plan (ingredients + steps).</li>
        <li><strong>Tips</strong> — digestion, consistency, exercise & ${goalLabel(a.goal).toLowerCase()}-specific guidance.</li>
        <li><strong>Weight tracker</strong> — log weekly weight, see trend vs your projected line.</li>
        <li><strong>Grocery list</strong> — weekly & monthly shopping list auto-built from the meal plan.</li>
      </ul>
    </div>

    <div class="tracker-card">
      <h3>How the maths works (for the curious)</h3>
      <p>Your <strong>BMR</strong> (calories at full rest) is ${r.bmr} kcal. Multiplied by an activity factor for "${ACTIVITY[a.activity].label.toLowerCase()}", your <strong>TDEE</strong> is ${r.tdee} kcal/day — what you'd eat to stay the same weight.</p>
      <p>For your goal, we ${a.goal === 'gain' ? 'add a sensible surplus' : a.goal === 'maintain' ? 'keep you at TDEE' : 'pull a moderate deficit'} to land at <strong>${r.calories} kcal/day</strong>. Protein is set high (${Math.round(r.macros.p / a.weight * 10) / 10} g/kg) to protect lean mass while you ${a.goal === 'gain' ? 'add' : 'lose'} weight.</p>
    </div>
  `;
}

function renderDiet() {
  const r = state.result;
  const html = r.plan.map(d => `
    <div class="day">
      <h3>${d.day} <span class="day-cal">~${d.total} kcal</span></h3>
      ${d.meals.map(m => m.recipe ? `
        <div class="meal-row">
          <div class="meal-time">${m.time}<br><small style="color:var(--muted);font-weight:400;text-transform:uppercase;font-size:0.7rem;letter-spacing:0.08em;">${m.slot}</small></div>
          <div class="meal-name">${m.recipe.emoji} ${m.recipe.name}<small>${m.recipe.blurb}</small></div>
          <div class="meal-macros">${m.recipe.macros.kcal} kcal<br>P ${m.recipe.macros.p}g · C ${m.recipe.macros.c}g · F ${m.recipe.macros.f}g</div>
        </div>` : '').join('')}
    </div>
  `).join('');
  $('#tab-diet').innerHTML = `
    <h2>7-Day Diet Chart</h2>
    <p class="muted">Daily target: ~${r.calories} kcal · Protein ${r.macros.p}g · Carbs ${r.macros.c}g · Fats ${r.macros.f}g</p>
    <div class="day-grid">${html}</div>
  `;
}

function renderRecipesTab() {
  const r = state.result;
  const all = r.usedRecipes;
  const filters = [
    { v: 'all', label: 'All' },
    { v: 'breakfast', label: 'Breakfast' },
    { v: 'lunch', label: 'Lunch' },
    { v: 'snack', label: 'Snack' },
    { v: 'dinner', label: 'Dinner' },
    { v: 'veg', label: 'Veg only' },
    { v: 'nonveg', label: 'Non-veg only' }
  ];
  const filterBar = `<div class="filter-bar">${filters.map(f => `<button class="g-tab ${state.recipeFilter === f.v ? 'active' : ''}" data-f="${f.v}">${f.label}</button>`).join('')}</div>`;
  const filtered = all.filter(r => {
    const f = state.recipeFilter;
    if (f === 'all') return true;
    if (f === 'veg' || f === 'nonveg') return r.diet === f;
    return r.meals.includes(f);
  });
  const body = filtered.map(r => `
    <div class="recipe-detail">
      <h3>${r.emoji} ${r.name}</h3>
      <div class="meta">
        <span class="tag ${r.diet}">${r.diet === 'veg' ? 'Veg' : 'Non-veg'}</span>
        <span class="tag">${r.time} min</span>
        <span class="tag">${r.servings} serving${r.servings>1?'s':''}</span>
        <span class="tag">${r.macros.kcal} kcal · P ${r.macros.p}g · C ${r.macros.c}g · F ${r.macros.f}g</span>
      </div>
      <p>${r.blurb}</p>
      <div class="cols">
        <div>
          <h4>Ingredients</h4>
          <ul>${r.ingredients.map(i => `<li>${i}</li>`).join('')}</ul>
        </div>
        <div>
          <h4>Steps</h4>
          <ol>${r.steps.map(s => `<li>${s}</li>`).join('')}</ol>
        </div>
      </div>
      <p class="recipe-source" style="margin-top: 16px;">${r.source}</p>
    </div>
  `).join('');
  $('#tab-recipes').innerHTML = `
    <h2>Your Recipes</h2>
    <p class="muted">${all.length} recipes in this week's rotation. Filter below.</p>
    ${filterBar}
    ${body || '<p class="muted">No recipes match that filter.</p>'}
  `;
  $$('.filter-bar .g-tab', $('#tab-recipes')).forEach(b => b.addEventListener('click', () => {
    state.recipeFilter = b.dataset.f;
    renderRecipesTab();
  }));
}

function renderTips() {
  const t = state.result.tips;
  $('#tab-tips').innerHTML = `
    <h2>Tips that make this stick</h2>
    <p class="muted">Read once, screenshot the ones you forget often.</p>
    <div class="tips-grid">
      <div class="tip"><h3>🌿 Digestion</h3><ul>${t.digestion.map(x => `<li>${x}</li>`).join('')}</ul></div>
      <div class="tip"><h3>🎯 Consistency</h3><ul>${t.consistency.map(x => `<li>${x}</li>`).join('')}</ul></div>
      <div class="tip"><h3>🏋️ Exercise in parallel</h3><ul>${t.exercise.map(x => `<li>${x}</li>`).join('')}</ul></div>
      <div class="tip"><h3>✨ For your goal</h3><ul>${t.goal.map(x => `<li>${x}</li>`).join('')}</ul></div>
    </div>
  `;
}

function renderTracker() {
  const r = state.result;
  const a = r.inputs;
  const start = a.weight;
  const dir = a.goal === 'gain' ? +1 : (a.goal === 'maintain' ? 0 : -1);
  const target = start + dir * r.timeline.kg;
  const weeks = r.timeline.weeks;

  // Header form
  $('#tab-tracker').innerHTML = `
    <h2>Weight tracker</h2>
    <p class="muted">Log once a week, same morning, after toilet, before food. Trend &gt; daily.</p>

    <div class="kpi-row">
      <div class="kpi"><h5>Start</h5><div class="v">${start}<span class="u">kg</span></div></div>
      <div class="kpi"><h5>Latest</h5><div class="v" id="latestKpi">—</div></div>
      <div class="kpi"><h5>Target</h5><div class="v">${target.toFixed(1)}<span class="u">kg</span></div></div>
      <div class="kpi"><h5>Progress</h5><div class="v" id="progressKpi">—</div></div>
    </div>

    <div class="tracker-card">
      <h3>Log this week's weight</h3>
      <div class="tracker-input">
        <div><label>Date</label><input type="date" id="weightDate" value="${new Date().toISOString().slice(0,10)}"></div>
        <div><label>Weight (kg)</label><input type="number" id="weightVal" step="0.1" placeholder="${start}"></div>
        <button class="btn btn-primary" id="logWeightBtn">Log entry</button>
      </div>
      <div class="chart-box"><canvas id="weightChart"></canvas></div>
      <table class="weight-log" id="weightTable">
        <thead><tr><th>Date</th><th>Weight</th><th>Δ vs start</th><th>Δ vs prev</th><th></th></tr></thead>
        <tbody></tbody>
      </table>
    </div>
  `;

  $('#logWeightBtn').addEventListener('click', () => {
    const d = $('#weightDate').value;
    const w = parseFloat($('#weightVal').value);
    if (!d || isNaN(w)) return alert('Date and weight please');
    state.weights = state.weights.filter(x => x.date !== d);
    state.weights.push({ date: d, weight: w });
    state.weights.sort((a, b) => a.date.localeCompare(b.date));
    saveJSON(STORAGE_KEYS.weights, state.weights);
    renderTrackerTable();
    drawChart();
    $('#weightVal').value = '';
  });

  renderTrackerTable();
  drawChart();

  function renderTrackerTable() {
    const tbody = $('#weightTable tbody');
    const list = state.weights;
    if (!list.length) {
      tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:var(--muted);padding:20px;">No entries yet — log your first week!</td></tr>';
      $('#latestKpi').innerHTML = '—';
      $('#progressKpi').innerHTML = '—';
      return;
    }
    const latest = list[list.length - 1];
    $('#latestKpi').innerHTML = `${latest.weight}<span class="u">kg</span>`;
    const totalChange = latest.weight - start;
    const targetChange = dir * r.timeline.kg;
    const pct = targetChange === 0 ? 100 : Math.max(0, Math.min(100, Math.round((totalChange / targetChange) * 100)));
    $('#progressKpi').innerHTML = `${pct}<span class="u">%</span>`;

    tbody.innerHTML = list.map((e, i) => {
      const dStart = +(e.weight - start).toFixed(1);
      const dPrev = i === 0 ? 0 : +(e.weight - list[i-1].weight).toFixed(1);
      const cls = v => v === 0 ? '' : (v < 0 ? 'down' : 'up');
      return `<tr>
        <td>${e.date}</td>
        <td>${e.weight} kg</td>
        <td class="delta ${cls(dStart)}">${dStart > 0 ? '+' : ''}${dStart}</td>
        <td class="delta ${cls(dPrev)}">${dPrev > 0 ? '+' : ''}${dPrev}</td>
        <td><button class="btn btn-ghost btn-sm" data-rm="${e.date}">Remove</button></td>
      </tr>`;
    }).join('');
    $$('button[data-rm]').forEach(b => b.addEventListener('click', () => {
      state.weights = state.weights.filter(x => x.date !== b.dataset.rm);
      saveJSON(STORAGE_KEYS.weights, state.weights);
      renderTrackerTable();
      drawChart();
    }));
  }

  function drawChart() {
    const c = $('#weightChart');
    if (!c) return;
    const ctx = c.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const box = c.parentElement.getBoundingClientRect();
    c.width = box.width * dpr; c.height = box.height * dpr;
    c.style.width = box.width + 'px'; c.style.height = box.height + 'px';
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, c.width, c.height);

    const W = box.width, H = box.height, pad = 30;
    const list = state.weights;

    const projection = [];
    for (let w = 0; w <= weeks; w++) projection.push(start + (target - start) * (w / weeks));
    const allVals = [...projection, ...list.map(l => l.weight)];
    const minV = Math.min(...allVals) - 1;
    const maxV = Math.max(...allVals) + 1;
    const xOf = w => pad + (W - 2*pad) * (w / weeks);
    const yOf = v => H - pad - (H - 2*pad) * ((v - minV) / (maxV - minV));

    // gridlines + axis labels
    ctx.strokeStyle = '#d9e3cf'; ctx.fillStyle = '#7a8a72'; ctx.font = '11px Inter';
    ctx.beginPath();
    for (let i = 0; i <= 4; i++) {
      const y = pad + ((H - 2*pad) * i / 4);
      ctx.moveTo(pad, y); ctx.lineTo(W - pad, y);
      const v = maxV - (maxV - minV) * i / 4;
      ctx.fillText(v.toFixed(0) + 'kg', 2, y + 4);
    }
    ctx.stroke();

    // projection line (dashed)
    ctx.setLineDash([6, 6]); ctx.strokeStyle = '#7aa17a'; ctx.lineWidth = 2;
    ctx.beginPath();
    projection.forEach((v, i) => i === 0 ? ctx.moveTo(xOf(i), yOf(v)) : ctx.lineTo(xOf(i), yOf(v)));
    ctx.stroke();
    ctx.setLineDash([]);

    // actual line + dots
    if (list.length) {
      const startDate = new Date(list[0].date);
      ctx.strokeStyle = '#3a5e3d'; ctx.lineWidth = 2.5; ctx.fillStyle = '#3a5e3d';
      ctx.beginPath();
      list.forEach((e, i) => {
        const dayDiff = (new Date(e.date) - startDate) / 86400000;
        const wk = dayDiff / 7;
        const x = xOf(wk), y = yOf(e.weight);
        i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      });
      ctx.stroke();
      list.forEach(e => {
        const dayDiff = (new Date(e.date) - startDate) / 86400000;
        const wk = dayDiff / 7;
        ctx.beginPath(); ctx.arc(xOf(wk), yOf(e.weight), 4, 0, Math.PI * 2); ctx.fill();
      });
    }

    // legend
    ctx.font = '11px Inter'; ctx.fillStyle = '#4a5a44';
    ctx.fillText('— — Projected', W - 130, pad - 14);
    ctx.fillStyle = '#3a5e3d';
    ctx.fillText('—  Actual', W - 60, pad - 14);
  }
}

function renderGrocery() {
  const r = state.result;
  const gr = r.grocery;
  const cur = state.groceryView;
  const data = gr[cur];
  const tabs = `<div class="grocery-tabs">
    <button class="g-tab ${cur==='weekly'?'active':''}" data-view="weekly">Weekly</button>
    <button class="g-tab ${cur==='monthly'?'active':''}" data-view="monthly">Monthly</button>
  </div>`;
  const cats = Object.entries(data).map(([cat, items]) => `
    <div class="grocery-cat">
      <h3>${catEmoji(cat)} ${cat}</h3>
      <ul>${items.map(i => `<li><span>${i.item}</span><span class="qty">${i.qty}</span></li>`).join('')}</ul>
    </div>
  `).join('');
  $('#tab-grocery').innerHTML = `
    <h2>Grocery list</h2>
    <p class="muted">Auto-built for 1 person from your meal plan. Double quantities if cooking for two.</p>
    ${tabs}
    <div class="grocery-grid">${cats}</div>
    <p class="muted" style="margin-top:24px;font-size:0.85rem;">Pantry items ("have" = check before you buy) usually last a month. Refresh produce + protein weekly.</p>
  `;
  $$('.grocery-tabs .g-tab').forEach(b => b.addEventListener('click', () => {
    state.groceryView = b.dataset.view;
    renderGrocery();
  }));
}

function catEmoji(c) {
  if (c.startsWith('Produce')) return '🥬';
  if (c.startsWith('Dals')) return '🌾';
  if (c.startsWith('Dairy')) return '🥛';
  if (c.startsWith('Proteins')) return '🍗';
  if (c.startsWith('Spices')) return '🧂';
  return '🛒';
}
