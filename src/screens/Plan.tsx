import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Carousel } from '../components/Carousel';
import { CalendarIcon, SendIcon } from '../components/Icons';
import { ArcDots } from '../components/ArcDots';
import { ItemRow } from '../components/ItemRow';
import { DotBar, Glass, Hero } from '../components/primitives';
import { TopBar } from '../components/Shell';
import { useGame } from '../state/game';
import { levelOf, xpIntoLevel, XP_PER_LEVEL } from '../lib/skills';
import { energyStrategy } from '../lib/priority';
import { duration, minutesNow } from '../lib/time';

export default function Plan() {
  const game = useGame();
  const [draft, setDraft] = useState('');
  const open = game.planOpen;
  const done = game.planItems.filter((i) => i.done);
  const total = game.doneToday + open.length;
  const left = Math.max(0, game.freeUntil - minutesNow());

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    game.addPlanTasks(draft);
    setDraft('');
  };

  return (
    <div className="screen">
      <TopBar
        right={
          <Link to="/plan/calendar" className="pill glass">
            <CalendarIcon />
            Calendar
          </Link>
        }
      />
      <h1 className="title">Today's run</h1>

      <Carousel label="Today">
        <Hero tone="magenta">
          <div className="row">
            <span className="label label--strong">Day progress</span>
            <span className="label label--strong">{duration(left)} left</span>
          </div>
          <div style={{ display: 'grid', justifyItems: 'center', gap: 4, padding: '6px 0' }}>
            <div className="big" style={{ fontSize: 52 }}>
              {game.doneToday}/{total}
            </div>
            <span className="muted" style={{ fontSize: 13 }}>
              blocks done
            </span>
          </div>
          <ArcDots progress={total ? game.doneToday / total : 0} />
        </Hero>
        <Hero tone="ember">
          <span className="label label--strong">Grit today</span>
          <div style={{ display: 'grid', justifyItems: 'center', gap: 4, padding: '6px 0' }}>
            <div className="big" style={{ fontSize: 52 }}>
              LV {levelOf(game.xp.grit)}
            </div>
            <span className="muted" style={{ fontSize: 13 }}>
              {xpIntoLevel(game.xp.grit)} / {XP_PER_LEVEL} XP
            </span>
          </div>
          <DotBar value={xpIntoLevel(game.xp.grit) / XP_PER_LEVEL} label="Grit XP" />
        </Hero>
      </Carousel>

      <Glass radius={28}>
        <form className="stack" style={{ gap: 12 }} onSubmit={submit}>
          <p className="muted" style={{ margin: 0 }}>
            Tell me what you need to get done and how long you've got. I'll order it by your energy and plan around your gym day.
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            <button type="button" className="chip" onClick={game.finishTop} disabled={!open.length}>
              Finished current
            </button>
            <button type="button" className="chip" onClick={() => game.setFreeUntil(Math.min(23 * 60 + 59, game.freeUntil + 30))}>
              30 min behind
            </button>
            <button type="button" className="chip" onClick={game.pullTasksIntoPlan}>
              Use my tasks
            </button>
          </div>
          <div className="composer">
            <label>
              <span className="sr-only">Message</span>
              <input className="field" type="text" placeholder="Laundry, 2 samples. Until 7pm" value={draft} onChange={(e) => setDraft(e.target.value)} />
            </label>
            <button type="submit" aria-label="Send" className="icon-btn icon-btn--solid">
              <SendIcon />
            </button>
          </div>
        </form>
      </Glass>

      {open.length + done.length > 0 ? (
        <Glass radius={26} padding="10px 16px">
          <div className="row" style={{ paddingBottom: 2 }}>
            <span className="label label--strong">{energyStrategy(game.energy)}</span>
            {done.length > 0 && (
              <button type="button" className="chip" style={{ height: 26 }} onClick={game.clearDone}>
                Clear done
              </button>
            )}
          </div>
          <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
            {open.map((it, i) => (
              <ItemRow key={it.id} item={it} showKind={false} badge={i === 0 ? 'Up next' : undefined} />
            ))}
            {done.map((it) => (
              <ItemRow key={it.id} item={it} showKind={false} />
            ))}
          </ul>
        </Glass>
      ) : (
        game.doneToday > 0 && (
          <p className="muted" style={{ margin: 0, textAlign: 'center' }}>
            Run complete · {game.doneToday} {game.doneToday === 1 ? 'block' : 'blocks'} done today. List cleared.
          </p>
        )
      )}
    </div>
  );
}
