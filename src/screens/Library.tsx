import { useState } from 'react';
import { db, type Exercise, type Muscle, type Equipment } from '../db';
import { type Data, activeWorkout, addExerciseToWorkout, addPlanItem, createExercise, updateExercise, lastPerformance, setLanguage, planItemsOf } from '../repo';
import { useT, exName, setText, num, dicts } from '../i18n';
import { effectiveTargets, fold, matchesQuery, nameMatches } from '../calc';
import { SUB_MUSCLES, SUB_LABELS, GROUP_OF, type SubMuscle } from '../muscles';
import { go } from '../App';
import { Icon, Sheet, Toaster, toast } from '../ui';
import { MusclePanel } from './MusclePanel';

const MUSCLES: Muscle[] = ['chest', 'back', 'shoulders', 'arms', 'legs', 'core'];
const EQUIP: Equipment[] = ['machine', 'dumbbell', 'barbell', 'cable', 'bodyweight', 'other'];

export function Library({ d, q }: { d: Data; q: URLSearchParams }) {
  const { t, lang } = useT();
  const pick = q.get('pick'); // 'workout' | 'plan:<id>'
  const planId = pick?.startsWith('plan:') ? pick.slice(5) : null;
  const [filter, setFilter] = useState<'mine' | 'all' | Muscle>('mine');
  const [subM, setSubM] = useState<SubMuscle | null>(null);
  const [equip, setEquip] = useState<Equipment | null>(null);
  const [query, setQuery] = useState('');
  const [edit, setEdit] = useState<Exercise | 'new' | null>(null);

  const words = fold(query.trim()).split(/\s+/).filter(Boolean);
  // search labels in both languages, so "Kabel bizeps" and "cable biceps" both work
  const labels = {
    equip: [dicts.de.equip, dicts.en.equip].flatMap((x) => Object.values(x)),
    muscles: SUB_MUSCLES.map((m) => `${SUB_LABELS.de[m]} ${SUB_LABELS.en[m]}`)
  };
  const list = d.exercises
    .filter((e) => {
      if (words.length) { if (!matchesQuery(e, words, { equip: [dicts.de.equip[e.equipment], dicts.en.equip[e.equipment]], muscles: labels.muscles })) return false; }
      else if (filter === 'mine' ? !e.isMine : filter !== 'all' && e.muscle !== filter && !(subM && effectiveTargets(e)[subM] === 1)) return false;
      if (equip && e.equipment !== equip) return false;
      if (subM && effectiveTargets(e)[subM] !== 1) return false;
      return true;
    })
    .sort((a, b) => Number(nameMatches(b, words)) - Number(nameMatches(a, words)) || (pick ? b.isMine - a.isMine : 0) || exName(a, lang).localeCompare(exName(b, lang)));
  const primaries = (e: Exercise) => (Object.entries(effectiveTargets(e)) as [SubMuscle, number][]).filter(([, w]) => w === 1).map(([m]) => SUB_LABELS[lang][m]).slice(0, 3).join(', ');
  const pickGroup = (g: 'mine' | 'all' | Muscle) => { setFilter(g); setSubM(null); setQuery(''); };

  const inPlan = new Set(planId ? planItemsOf(d, planId).map((p) => p.exerciseId) : []);
  const backHref = planId ? `#/plans/${planId}` : pick === 'workout' ? '#/workout' : '#/plans';

  const choose = async (e: Exercise) => {
    if (pick === 'workout') {
      const w = activeWorkout(d);
      if (w) await addExerciseToWorkout(d, w.id, e.id);
      go('#/workout');
    } else if (planId) {
      await addPlanItem(d, planId, e.id);
      toast(`${exName(e, lang)} ${t.added2}`);
    } else setEdit(e);
  };

  return (
    <main className={`screen${pick ? ' no-nav' : ''}`}>
      <div className="between">
        <a className="link-btn" href={backHref}>← {pick ? t.back : t.plans}</a>
        <div className="seg" style={{ padding: 2 }}>
          <button className={lang === 'de' ? 'on' : ''} style={{ minHeight: 36, minWidth: 48 }} onClick={() => setLanguage('de')} aria-label="Deutsch">DE</button>
          <button className={lang === 'en' ? 'on' : ''} style={{ minHeight: 36, minWidth: 48 }} onClick={() => setLanguage('en')} aria-label="English">EN</button>
        </div>
      </div>
      <div className="between mt8" style={{ alignItems: 'flex-end' }}>
        <h1 className="h1">{pick ? t.pickExercise : t.exercises}</h1>
        <button className="btn sm" onClick={() => setEdit('new')}>+ {t.newEx}</button>
      </div>
      <label className="field mt12">{Icon.search()}
        <input id="lib-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t.searchHint} aria-label={t.search} />
        {query && <button className="link-btn" style={{ minHeight: 36 }} aria-label={t.cancel} onClick={() => setQuery('')}>{Icon.close(16)}</button>}
      </label>
      <div className="chips scroll mt12" role="group" aria-label={t.musclesTitle}>
        {(['mine', 'all'] as const).map((g) => <button key={g} className={`chip${filter === g && !words.length ? ' on' : ''}`} aria-pressed={filter === g} onClick={() => pickGroup(g)}>{g === 'mine' ? t.mine : t.all}</button>)}
        {MUSCLES.map((m) => <button key={m} className={`chip${filter === m && !words.length ? ' on' : ''}`} aria-pressed={filter === m} onClick={() => pickGroup(m)}>{t.muscles[m]}</button>)}
      </div>
      {filter !== 'mine' && filter !== 'all' && !words.length && (
        <div className="chips scroll mt8" role="group" aria-label={t.hitsDirectly}>
          {SUB_MUSCLES.filter((m) => GROUP_OF[m] === filter).map((m) => (
            <button key={m} className={`chip${subM === m ? ' hot' : ''}`} style={{ textTransform: 'none', letterSpacing: 0, fontSize: 14, minHeight: 36 }}
              aria-pressed={subM === m} onClick={() => setSubM(subM === m ? null : m)}>{SUB_LABELS[lang][m]}</button>
          ))}
        </div>
      )}
      <div className="chips scroll mt8" role="group" aria-label={t.equipment}>
        <button className={`chip${!equip ? ' on' : ''}`} style={{ minHeight: 36, fontSize: 14 }} aria-pressed={!equip} onClick={() => setEquip(null)}>{t.allEquipment}</button>
        {EQUIP.map((q) => <button key={q} className={`chip${equip === q ? ' on' : ''}`} style={{ minHeight: 36, fontSize: 14 }} aria-pressed={equip === q} onClick={() => setEquip(equip === q ? null : q)}>{t.equip[q]}</button>)}
      </div>
      <span className="small muted mt12">{t.exercisesN(list.length)}{words.length && filter !== 'all' ? ` · ${t.searchAll}` : ''}{subM ? ` · ${t.hitsDirectly}: ${SUB_LABELS[lang][subM]}` : ''}</span>

      <div className="list mt8">
        {list.map((e) => {
          const lp = lastPerformance(d, e.id);
          const already = inPlan.has(e.id);
          return (
            <div key={e.id} className="item">
              <button className="grow" style={{ background: 'none', border: 0, padding: '10px 0', textAlign: 'left', color: 'inherit' }} onClick={() => choose(e)}>
                <span className="title" style={{ display: 'block' }}>{exName(e, lang)}</span>
                <span className="sub" style={{ display: 'block' }}>{t.equip[e.equipment]} · {primaries(e)}{e.gymNote ? ` · ${e.gymNote}` : ''}</span>
              </button>
              {e.isMine === 1 && filter !== 'mine' && <span className="tag">{t.mine}</span>}
              <span className="val">{lp ? setText(lp.sets[0], e.loadType, lang) : '—'}</span>
              {pick && (
                <button className={`roundbtn${already ? ' on' : ''}`} aria-label={exName(e, lang)} onClick={() => choose(e)}>{already ? '✓' : '+'}</button>
              )}
            </div>
          );
        })}
        {!list.length && <div className="empty">{t.nothingFound}</div>}
      </div>

      {planId && <a className="btn primary block mt24" href={backHref}>{t.finish}</a>}
      {edit && <EditSheet d={d} ex={edit === 'new' ? null : edit} initialName={edit === 'new' ? query : ''} onClose={() => setEdit(null)}
        onCreated={async (id) => { setEdit(null); const ex = await db.exercises.get(id); if (ex && pick) choose(ex); }} />}
      <Toaster />
    </main>
  );
}

function EditSheet({ d, ex, initialName, onClose, onCreated }: { d: Data; ex: Exercise | null; initialName: string; onClose: () => void; onCreated: (id: string) => void }) {
  const { t, lang } = useT();
  const [nameDe, setDe] = useState(ex?.nameDe ?? initialName);
  const [nameEn, setEn] = useState(ex?.nameEn ?? '');
  const [muscle, setMuscle] = useState<Muscle>(ex?.muscle ?? 'chest');
  const [equipment, setEquip] = useState<Equipment>(ex?.equipment ?? 'machine');
  const [gymNote, setNote] = useState(ex?.gymNote ?? '');
  const [step, setStep] = useState(ex ? num(ex.weightStep, lang) : '');
  const [mine, setMine] = useState(ex ? ex.isMine === 1 : true);

  const save = async () => {
    if (!nameDe.trim()) return;
    if (ex) {
      const s = parseFloat(step.replace(',', '.'));
      await updateExercise(ex.id, { nameDe: nameDe.trim(), nameEn: nameEn.trim() || nameDe.trim(), gymNote: gymNote.trim(), isMine: mine ? 1 : 0, ...(s > 0 ? { weightStep: s } : {}) });
      onClose();
    } else {
      onCreated(await createExercise({ nameDe: nameDe.trim(), nameEn: nameEn.trim(), muscle, equipment, gymNote: gymNote.trim() }));
    }
  };

  return (
    <Sheet onClose={onClose} label={ex ? exName(ex, lang) : t.newEx}>
      <div className="between">
        <span className="eyebrow">{ex ? t.exercises : t.newEx}</span>
        <button className="icon-btn" style={{ width: 44, height: 44 }} aria-label={t.cancel} onClick={onClose}>{Icon.close()}</button>
      </div>
      <label className="field"><span className="small" style={{ width: 120 }}>{t.nameDe}</span><input value={nameDe} onChange={(e) => setDe(e.target.value)} /></label>
      <label className="field"><span className="small" style={{ width: 120 }}>{t.nameEn}</span><input value={nameEn} onChange={(e) => setEn(e.target.value)} /></label>
      {!ex && (
        <>
          <label className="field"><span className="small" style={{ width: 120 }}>{t.muscle}</span>
            <select value={muscle} onChange={(e) => setMuscle(e.target.value as Muscle)}>{MUSCLES.map((m) => <option key={m} value={m}>{t.muscles[m]}</option>)}</select>
          </label>
          <label className="field"><span className="small" style={{ width: 120 }}>{t.equipment}</span>
            <select value={equipment} onChange={(e) => setEquip(e.target.value as Equipment)}>{EQUIP.map((m) => <option key={m} value={m}>{t.equip[m]}</option>)}</select>
          </label>
        </>
      )}
      <label className="field"><span className="small" style={{ width: 120 }}>{t.gymNote}</span><input value={gymNote} onChange={(e) => setNote(e.target.value)} /></label>
      {ex && (
        <>
          <label className="field"><span className="small" style={{ width: 120 }}>± KG</span><input inputMode="decimal" value={step} onChange={(e) => setStep(e.target.value)} /></label>
          <button className={`chip${mine ? ' hot' : ''}`} style={{ alignSelf: 'flex-start', minHeight: 44 }} aria-pressed={mine} onClick={() => setMine(!mine)}>{mine ? '✓ ' : ''}{t.inMine}</button>
        </>
      )}
      <button className="btn primary block" onClick={save} disabled={!nameDe.trim()}>{ex ? t.save : t.create}</button>
      {ex && <div style={{ borderTop: '1px solid var(--line)', paddingTop: 14 }}><MusclePanel ex={d.ex.get(ex.id) ?? ex} /></div>}
    </Sheet>
  );
}
