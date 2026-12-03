import { USER_VARIANTS } from './evidence';
import EXTRA from '../research/new-exercises.json';
import { db, base, uuid7, slug, DEFAULT_SUPERSETS, type Exercise, type Muscle, type Equipment, type LoadType } from './db';

// [de, en, muscle, equipment, loadType, step, mine]
type Row = [string, string, Muscle, Equipment, LoadType, number, 0 | 1];

const LIB: Row[] = [
  // Default "mine" exercises
  ['Dips', 'Dips', 'chest', 'bodyweight', 'bodyweightPlus', 2.5, 1],
  ['Klimmzüge', 'Pull-ups', 'back', 'bodyweight', 'bodyweightPlus', 2.5, 1],
  ['Latzug', 'Lat Pulldown', 'back', 'machine', 'weight', 5, 1],
  ['Rudern Maschine', 'Seated Row', 'back', 'machine', 'weight', 5, 1],
  ['Butterfly', 'Pec Deck Fly', 'chest', 'machine', 'weight', 5, 1],
  ['Schrägbankdrücken KH', 'Incline Dumbbell Press', 'chest', 'dumbbell', 'perHand', 2, 1],
  ['Skullcrusher KH', 'Dumbbell Skull Crusher', 'arms', 'dumbbell', 'perHand', 2, 1],
  ['Bizepscurls KH', 'Dumbbell Biceps Curl', 'arms', 'dumbbell', 'perHand', 2, 1],
  ['Schulterdrücken KH', 'Dumbbell Shoulder Press', 'shoulders', 'dumbbell', 'perHand', 2, 1],
  ['Seitheben KH', 'Dumbbell Lateral Raise', 'shoulders', 'dumbbell', 'perHand', 2, 1],
  // Base library
  ['Bankdrücken', 'Bench Press', 'chest', 'barbell', 'weight', 2.5, 0],
  ['Bankdrücken KH', 'Dumbbell Bench Press', 'chest', 'dumbbell', 'perHand', 2, 0],
  ['Schrägbankdrücken LH', 'Incline Bench Press', 'chest', 'barbell', 'weight', 2.5, 0],
  ['Brustpresse', 'Chest Press', 'chest', 'machine', 'weight', 5, 0],
  ['Kabel Crossover', 'Cable Crossover', 'chest', 'cable', 'weight', 2.5, 0],
  ['Liegestütze', 'Push-ups', 'chest', 'bodyweight', 'bodyweightPlus', 2.5, 0],
  ['Kabelrudern', 'Cable Row', 'back', 'cable', 'weight', 5, 0],
  ['Langhantelrudern', 'Barbell Row', 'back', 'barbell', 'weight', 2.5, 0],
  ['KH-Rudern einarmig', 'One-Arm Dumbbell Row', 'back', 'dumbbell', 'perHand', 2, 0],
  ['Reverse Butterfly', 'Reverse Pec Deck', 'back', 'machine', 'weight', 5, 0],
  ['Kreuzheben', 'Deadlift', 'back', 'barbell', 'weight', 5, 0],
  ['Rückenstrecker', 'Back Extension', 'back', 'bodyweight', 'bodyweightPlus', 2.5, 0],
  ['Schulterpresse', 'Shoulder Press Machine', 'shoulders', 'machine', 'weight', 5, 0],
  ['Face Pulls', 'Face Pulls', 'shoulders', 'cable', 'weight', 2.5, 0],
  ['Seitheben Kabel', 'Cable Lateral Raise', 'shoulders', 'cable', 'weight', 2.5, 0],
  ['Frontheben KH', 'Dumbbell Front Raise', 'shoulders', 'dumbbell', 'perHand', 2, 0],
  ['Hammercurls', 'Hammer Curl', 'arms', 'dumbbell', 'perHand', 2, 0],
  ['Bizepscurl Maschine', 'Biceps Curl Machine', 'arms', 'machine', 'weight', 5, 0],
  ['Bizepscurl LH', 'Barbell Curl', 'arms', 'barbell', 'weight', 2.5, 0],
  ['Trizepsdrücken Kabel', 'Cable Triceps Pushdown', 'arms', 'cable', 'weight', 2.5, 0],
  ['Trizeps Überkopf KH', 'Overhead Dumbbell Extension', 'arms', 'dumbbell', 'perHand', 2, 0],
  ['Beinpresse', 'Leg Press', 'legs', 'machine', 'weight', 10, 0],
  ['Beinstrecker', 'Leg Extension', 'legs', 'machine', 'weight', 5, 0],
  ['Beinbeuger', 'Leg Curl', 'legs', 'machine', 'weight', 5, 0],
  ['Kniebeuge', 'Barbell Squat', 'legs', 'barbell', 'weight', 2.5, 0],
  ['Ausfallschritte KH', 'Dumbbell Lunges', 'legs', 'dumbbell', 'perHand', 2, 0],
  ['Wadenheben', 'Calf Raise', 'legs', 'machine', 'weight', 5, 0],
  ['Rumänisches Kreuzheben', 'Romanian Deadlift', 'legs', 'barbell', 'weight', 2.5, 0],
  ['Crunches', 'Crunches', 'core', 'bodyweight', 'bodyweightPlus', 2.5, 0],
  ['Beinheben hängend', 'Hanging Leg Raise', 'core', 'bodyweight', 'bodyweightPlus', 2.5, 0],
  ['Bauchmaschine', 'Ab Crunch Machine', 'core', 'machine', 'weight', 5, 0]
];

// Extended library (Dec 2026): research/new-exercises.json = [de, en, muscle, equipment, loadType, step]
for (const [de, en, muscle, equipment, loadType, step] of EXTRA as [string, string, Muscle, Equipment, LoadType, number][]) {
  LIB.push([de, en, muscle, equipment, loadType, step, 0]);
}

const PLANS: [string, 'active' | 'paused', string[]][] = [
  ['Push', 'active', ['Schrägbankdrücken KH', 'Dips', 'Butterfly', 'Schulterdrücken KH', 'Seitheben KH', 'Skullcrusher KH']],
  ['Pull', 'active', ['Klimmzüge', 'Latzug', 'Rudern Maschine', 'Bizepscurls KH', 'Seitheben KH']],
  ['Arme / Schultern', 'active', ['Schulterdrücken KH', 'Seitheben KH', 'Bizepscurls KH', 'Skullcrusher KH', 'Dips']],
  ['Ganzkörper', 'active', ['Klimmzüge', 'Dips', 'Schrägbankdrücken KH', 'Rudern Maschine']],
  ['Legs', 'paused', ['Beinpresse', 'Beinstrecker', 'Beinbeuger', 'Wadenheben']]
];

export async function seedIfEmpty() {
  await db.transaction('rw', [db.exercises, db.plans, db.planItems, db.settings], async () => {
    if ((await db.settings.count()) > 0) return;
    const byName = new Map<string, Exercise>();
    const exercises: Exercise[] = LIB.map(([nameDe, nameEn, muscle, equipment, loadType, weightStep, isMine]) => {
      const e: Exercise = { ...base(), nameDe, nameEn, muscle, equipment, loadType, weightStep, gymNote: '', isMine, isCustom: 0, key: slug(nameEn), variant: USER_VARIANTS[slug(nameEn)] ?? null, targets: null };
      byName.set(nameDe, e);
      return e;
    });
    await db.exercises.bulkAdd(exercises);
    let order = 0;
    for (const [name, status, names] of PLANS) {
      const plan = { ...base(), name, sortOrder: order++, status };
      await db.plans.add(plan);
      const pair = DEFAULT_SUPERSETS.find(([p]) => p === name);
      const sid = pair ? uuid7() : null;
      await db.planItems.bulkAdd(
        names.map((n, i) => ({
          ...base(), planId: plan.id, exerciseId: byName.get(n)!.id, sortOrder: i, defaultSets: 3,
          supersetId: pair && (n === pair[1] || n === 'Seitheben KH') ? sid : null
        }))
      );
    }
    await db.settings.add({ ...base(), id: 'settings', language: 'de', gymName: '' });
  });
}

/**
 * Adds library exercises that are missing in this database (e.g. exercises added in an app update).
 * Matches by library key, so renamed or user-edited exercises are never duplicated.
 */
const RENAMED_DE: Record<string, string> = { 'Scottcurls LH': 'Preacher Curls LH', 'Scottcurls KH': 'Preacher Curls KH' };

export async function syncLibrary() {
  await db.transaction('rw', db.exercises, async () => {
    const have = new Set((await db.exercises.toArray()).map((e) => e.key ?? slug(e.nameEn)));
    const add: Exercise[] = [];
    for (const [nameDe, nameEn, muscle, equipment, loadType, weightStep] of LIB) {
      const key = slug(nameEn);
      if (have.has(key)) continue;
      add.push({ ...base(), nameDe, nameEn, muscle, equipment, loadType, weightStep, gymNote: '', isMine: 0, isCustom: 0, key, variant: USER_VARIANTS[key] ?? null, targets: null });
      have.add(key);
    }
    if (add.length) await db.exercises.bulkAdd(add);
    // renamed library names: only if the user has not changed the name themselves
    const now = Date.now();
    await db.exercises.filter((e) => !e.isCustom && e.nameDe in RENAMED_DE).modify((e) => { e.nameDe = RENAMED_DE[e.nameDe]; e.updatedAt = now; });
  });
}
