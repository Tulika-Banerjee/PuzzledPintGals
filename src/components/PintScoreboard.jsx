import React, { useState } from 'react';
import { Award, Brain, CalendarCheck, CalendarDays, ChefHat, ChevronDown, CircleCheck, CircleDashed, Clock3, Coffee, Dog, Gift, Lightbulb, Target, Trophy } from 'lucide-react';
import { formatActiveTime, playerTokenNames, rankPlayers, SEASON_MAX_POINTS } from '../competition/standings';
import CalendarPicker from './CalendarPicker';
import { bonusPoints } from './atlanta/cityBonus';

const tokenIcons = { ramyani: Coffee, priya: Dog, upasana: ChefHat, savani: Brain };

const views = [
  { id: 'overall', label: 'Overall' },
  { id: 'daily', label: 'Daily' },
  { id: 'stats', label: 'Stats' },
];

function PlayerToken({ slug, rank }) {
  const Icon = tokenIcons[slug];
  return <span className="pint-scoreboard-token" aria-hidden="true">
    {Icon ? <Icon strokeWidth={1.65} /> : <span className="pint-scoreboard-rock" />}
    {rank && <span className="pint-scoreboard-rank" data-rank={rank}>{rank}</span>}
  </span>;
}

function PlayerDetails({ player, view }) {
  const { completed, points, elapsedMs, hints, best, puzzlePoints } = player;
  const season = [
    [CalendarCheck, 'Puzzles solved', `${completed}/24`],
    [Trophy, 'Total points', points.toLocaleString()],
    ...(player.bonusPoints ? [[Gift, 'City bonus', `+${player.bonusPoints} pts`]] : []),
  ];

  let metrics = season;
  if (view === 'daily') {
    metrics = [
      [completed ? CircleCheck : CircleDashed, 'Status', completed ? 'Solved' : 'No score'],
      [Clock3, 'Active time', completed ? formatActiveTime(elapsedMs) : '—'],
      [Lightbulb, 'Hints used', completed ? hints : '—'],
    ];
  } else if (view === 'stats') {
    metrics = [
      [Target, 'Avg. points', completed ? (puzzlePoints / completed).toFixed(1) : '—'],
      [Clock3, 'Avg. time', completed ? formatActiveTime(elapsedMs / completed) : '—'],
      ...season,
      [Lightbulb, 'Total hints', hints],
      [Award, 'Best day', best ? `Dec ${best.day}` : '—', best ? `${best.points} pts` : null],
    ];
  }
  return <>
    <div className="pint-scoreboard-details-heading"><PlayerToken slug={player.slug}/><strong>{player.name}</strong></div>
    <dl>{metrics.map(([Icon, label, value, note]) => <div key={label}>
      <dt><Icon size={14} aria-hidden="true"/><span>{label}</span></dt>
      <dd>{value}{note && <small>{note}</small>}</dd>
    </div>)}</dl>
  </>;
}

export default function PintScoreboard({ friend, board, expanded, onToggle, status, children }) {
  const [selected, setSelected] = useState(friend);
  const [view, setView] = useState('overall');
  const [pickedDay, setPickedDay] = useState(null);
  const openDays = board?.openDays ?? 0;
  const day = Math.min(pickedDay ?? openDays, openDays);
  const daily = view === 'daily';
  const stats = view === 'stats';
  const final = board?.finalScores === true;
  const players = board ? rankPlayers(daily
    ? board.players.map(player => ({ ...player, days: player.days.filter(result => result.day === day) }))
    : board.players,!daily && final) : [];
  const active = players.find(player => player.slug === selected);
  const maximum = view === 'overall' ? SEASON_MAX_POINTS + (final ? bonusPoints : 0) : 100;

  function handleTabKey(event, index) {
    const direction = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    const next = direction ? (index + direction + views.length) % views.length
      : event.key === 'Home' ? 0 : event.key === 'End' ? views.length - 1 : null;
    if (next === null) return;
    event.preventDefault();
    setView(views[next].id);
    event.currentTarget.parentElement.children[next].focus();
  }

  return (
    <aside className="pint-scoreboard" aria-label="The Pint Board" data-expanded={expanded}>
      <h2 className="pint-scoreboard-heading">
        <button type="button" className="pint-scoreboard-toggle" aria-label="The Pint Board" aria-expanded={expanded}
          aria-controls="pint-scoreboard-chart" title={expanded ? 'Hide the Pint Board' : 'Show the Pint Board'}
          onClick={onToggle}>
          <Trophy size={18} aria-hidden="true" />
          <span>The Pint Board</span>
          <ChevronDown size={16} className="pint-scoreboard-chevron" aria-hidden="true" />
        </button>
      </h2>
      <div id="pint-scoreboard-chart" className="pint-scoreboard-chart" hidden={!expanded}>
        {status && <p className="pint-scoreboard-status" role="status">{status}</p>}
        {players.length > 0 && <>
          <div className="pint-scoreboard-tabs" role="tablist" aria-label="Pint Board views">
            {views.map(({ id, label }, index) => <button key={id} id={`pint-scoreboard-${id}`} type="button" role="tab"
              aria-controls="pint-scoreboard-view" aria-selected={view === id} tabIndex={view === id ? 0 : -1}
              onClick={() => setView(id)} onKeyDown={event => handleTabKey(event, index)}>{label}</button>)}
          </div>
          <div id="pint-scoreboard-view" role="tabpanel" aria-labelledby={`pint-scoreboard-${view}`}>
            {daily && openDays > 0 && <div className="pint-scoreboard-date">
              <CalendarDays size={18} aria-hidden="true"/>
              <CalendarPicker label="Puzzle date" value={String(day)} onChange={value => setPickedDay(Number(value))}
                choices={Array.from({ length: openDays }, (_, index) => ({ value: String(index + 1), label: `December ${index + 1}` }))}/>
            </div>}
            <p className="pint-scoreboard-scale">{stats ? 'Average points per solve · 100 max'
              : daily ? (day ? 'Daily points · 100 max' : 'Daily scores open December 1.')
                : `${final ? 'Final standings' : 'Season points'} · ${maximum.toLocaleString()} max`}</p>
            <ol className="pint-scoreboard-players" aria-label={`${views.find(item => item.id === view).label} standings`}>
              {players.map(({ slug, name, points, puzzlePoints, rank, completed }) => {
                const token = playerTokenNames[slug]?.toLowerCase();
                const markedRank = !stats && (completed > 0 || points > 0) ? rank : null;
                const value = (daily || stats) && !completed ? null : stats ? puzzlePoints / completed : points;
                const score = value === null ? '—' : stats ? value.toFixed(1) : value.toLocaleString();
                const scoreLabel = value === null ? 'no score yet' : `${score} ${stats ? 'average points' : 'points'}`;
                return (
                  <li key={slug}>
                    <button type="button" className="pint-scoreboard-player" data-player={slug}
                      aria-label={`${name}, ${token}, ${scoreLabel}${markedRank ? `, rank ${markedRank}` : ''}`}
                      aria-pressed={slug === selected} data-advent-cue="cheers" onClick={() => setSelected(slug)}>
                      <PlayerToken slug={slug} rank={markedRank}/>
                      <span className="pint-scoreboard-player-score">
                        <span className="pint-scoreboard-player-label">
                          <span className="pint-scoreboard-name">{name}</span>
                          <span className="pint-scoreboard-total">{score}{value !== null && !stats && ' pts'}</span>
                        </span>
                        <span className="pint-scoreboard-bar" aria-hidden="true">
                          <span style={{ '--pint-fill': (value ?? 0) / maximum }} />
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
            {active && <div className="pint-scoreboard-details" data-player={active.slug} aria-live="polite">
              <PlayerDetails player={active} view={view}/>
            </div>}
          </div>
        </>}
        {children}
      </div>
    </aside>
  );
}
