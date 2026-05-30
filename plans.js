/* Diet-plan engine
   - BMR via Mifflin-St Jeor
   - TDEE = BMR × activity factor
   - Calorie target adjusted by goal
   - Macros split by goal
   - 7-day meal plan picks recipes that match diet pref, goal & meal slot
*/

const ACTIVITY = {
  sedentary: { factor: 1.30, label: 'Desk job, almost no exercise' },
  light:     { factor: 1.45, label: 'Walks + 1-2 light workouts a week' },
  moderate:  { factor: 1.60, label: '3-4 workouts a week' },
  active:    { factor: 1.75, label: '5-6 workouts a week, on feet a lot' }
};

const GOAL_DELTA = {
  loss:     -500,
  mild_loss:-300,
  maintain:  0,
  gain:    +350
};

function calcBMR({ gender, weight, heightCm, age }) {
  // Mifflin-St Jeor
  const base = 10 * weight + 6.25 * heightCm - 5 * age;
  return Math.round(gender === 'male' ? base + 5 : base - 161);
}

function ftInchesToCm(ft, inches) {
  return Math.round((ft * 12 + inches) * 2.54);
}

function realisticTimeline({ weight, goal }) {
  // Healthy: 0.5–0.75 kg/week loss; 0.25–0.5 kg/week gain (lean)
  if (goal === 'loss') {
    const kg = Math.max(2, Math.round(weight * 0.08));   // ~8% body weight
    const weeks = Math.round(kg / 0.6);
    return { kg, weeks, rate: 0.6 };
  }
  if (goal === 'gain') {
    const kg = 4;
    const weeks = Math.round(kg / 0.35);
    return { kg, weeks, rate: 0.35 };
  }
  return { kg: 0, weeks: 12, rate: 0 };
}

function macroSplit(goal) {
  // % of calories. Protein high for loss + gain.
  if (goal === 'loss' || goal === 'mild_loss') return { p: 0.30, c: 0.40, f: 0.30 };
  if (goal === 'gain') return { p: 0.25, c: 0.50, f: 0.25 };
  return { p: 0.25, c: 0.45, f: 0.30 }; // maintain
}

function buildPlan(answers) {
  const { gender, ftHeight, inchHeight, weight, age, activity, goal, dietPref, timelineKg, timelineWeeks } = answers;
  const heightCm = ftInchesToCm(ftHeight, inchHeight);
  const bmr = calcBMR({ gender, weight, heightCm, age });
  const tdee = Math.round(bmr * ACTIVITY[activity].factor);

  // Auto timeline if not provided
  let tl = (timelineKg && timelineWeeks)
    ? { kg: timelineKg, weeks: timelineWeeks, rate: +(timelineKg / timelineWeeks).toFixed(2) }
    : realisticTimeline({ weight, goal });

  // Adjust calories: if user provided aggressive timeline, cap deficit
  let calories = tdee + GOAL_DELTA[goal];
  if (goal === 'loss') {
    const targetDeficit = Math.round((tl.rate * 7700) / 7); // 7700 kcal ≈ 1kg fat
    calories = Math.max(tdee - Math.min(targetDeficit, 750), gender === 'female' ? 1200 : 1500);
  } else if (goal === 'gain') {
    const surplus = Math.round((tl.rate * 7700) / 7);
    calories = tdee + Math.min(surplus, 500);
  }
  calories = Math.round(calories / 10) * 10;

  const ms = macroSplit(goal);
  const protein = Math.round((calories * ms.p) / 4);
  const carbs   = Math.round((calories * ms.c) / 4);
  const fats    = Math.round((calories * ms.f) / 9);

  // Filter recipes
  const dietOk = r => dietPref === 'nonveg' ? true : r.diet === 'veg';
  const goalKey = (goal === 'mild_loss') ? 'loss' : goal;
  const pool = RECIPES.filter(r => dietOk(r) && r.goals.includes(goalKey));

  // Build 7-day plan
  const days = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
  const meals = [
    { slot: 'breakfast', time: '8:00 AM', target: 0.25 },
    { slot: 'snack',     time: '11:30 AM', target: 0.10 },
    { slot: 'lunch',     time: '1:30 PM',  target: 0.30 },
    { slot: 'snack',     time: '5:00 PM',  target: 0.10 },
    { slot: 'dinner',    time: '8:00 PM',  target: 0.25 }
  ];

  // Shuffle helper (deterministic per session for stable rendering)
  const seed = (Date.now() % 100000) + weight + age;
  const rng = mulberry32(seed);
  const pickFor = (slot, used) => {
    const candidates = pool.filter(r => r.meals.includes(slot) && !used.has(r.id));
    const list = candidates.length ? candidates : pool.filter(r => r.meals.includes(slot));
    if (!list.length) return null;
    return list[Math.floor(rng() * list.length)];
  };

  const plan = days.map(day => {
    const used = new Set();
    const dayMeals = meals.map(m => {
      const r = pickFor(m.slot, used);
      if (r) used.add(r.id);
      return { ...m, recipe: r };
    });
    const total = dayMeals.reduce((s, m) => s + (m.recipe ? m.recipe.macros.kcal : 0), 0);
    return { day, meals: dayMeals, total };
  });

  // Recipes actually used in the plan, deduped
  const usedRecipeIds = new Set();
  plan.forEach(d => d.meals.forEach(m => m.recipe && usedRecipeIds.add(m.recipe.id)));
  const usedRecipes = RECIPES.filter(r => usedRecipeIds.has(r.id));

  return {
    inputs: answers,
    heightCm,
    bmr, tdee, calories,
    macros: { p: protein, c: carbs, f: fats },
    timeline: tl,
    plan,
    usedRecipes
  };
}

// Tips library
function tipsFor(goal) {
  const common = {
    digestion: [
      'Sit cross-legged on the floor for 5 minutes after lunch — vajrasana aids digestion.',
      'Sip warm jeera/saunf water 20 min after a heavy meal instead of cold water.',
      'Chew each bite 20+ times — most "bloating" is unchewed food.',
      'Last meal 2.5–3 hours before bed; your gut is not a 24/7 service.'
    ],
    consistency: [
      'Pre-cook 2 base proteins (dal + paneer/chicken) every Sunday — saves 30 min daily.',
      'Use the same 3 breakfasts on rotation Mon-Fri. Decision fatigue kills diets.',
      'Photograph the plate before eating — keeps portions honest.',
      'Track only one thing: protein per meal. Everything else follows.'
    ],
    exercise: [
      'Walk 8,000–10,000 steps a day — break it into 3 × 15 minute walks if needed.',
      'Strength train 3× a week, 40 minutes. Compound lifts: squat, push, pull, hinge.',
      'Take a 10-min walk after every meal — 20% better blood sugar control.',
      'Stretch hip flexors and chest 5 min daily — desk job damage control.'
    ]
  };
  const goalSpecific = {
    loss: [
      'Eat 1.6–2.0 g protein per kg of bodyweight to preserve muscle.',
      'Cut liquid calories first — chai with sugar, juice, sweet lattes.',
      'Sleep 7+ hours. Sleep debt = sugar cravings the next day.',
      'Weigh weekly, same morning, after toilet, before water. Trends, not days.'
    ],
    gain: [
      'Calorie surplus, but quality first: ghee, peanut butter, paneer, eggs, banana.',
      'Train heavier each week — progressive overload drives lean gain.',
      'Drink a smoothie after workouts (milk + banana + peanut butter + whey/sattu).',
      'Don\'t mistake "bulking" for junk food. Aim for clean 300-500 kcal surplus.'
    ],
    maintain: [
      'Mind the weekend drift — Sunday brunch often equals 2 days of deficit.',
      'Get 30 g fiber daily — dal, sabzi, whole fruit, sprouts.',
      'Vary protein sources weekly to broaden amino & micronutrient profile.',
      'Schedule a "deload" food week every 8-10 weeks — light, home-cooked, no eat-outs.'
    ]
  };
  const goalKey = goal === 'mild_loss' ? 'loss' : goal;
  return {
    digestion: common.digestion,
    consistency: common.consistency,
    exercise: common.exercise,
    goal: goalSpecific[goalKey] || goalSpecific.maintain
  };
}

// Tiny PRNG for stable shuffling
function mulberry32(a) {
  return function () {
    let t = (a += 0x6D2B79F5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

window.buildPlan = buildPlan;
window.tipsFor = tipsFor;
window.realisticTimeline = realisticTimeline;
window.ACTIVITY = ACTIVITY;
