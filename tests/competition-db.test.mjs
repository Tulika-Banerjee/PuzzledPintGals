import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { calculateScore, scoringRules } from '../public/puzzles/competition-scoring.js';
import { puzzleSchedule } from '../public/puzzles/puzzle-schedule.js';
import { bonusPoints, giftSolutions } from '../src/components/atlanta/cityBonus.js';

const users = ['00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000003'];

test('migration enforces identity, bounds, scoring parity, dates, idempotency, privacy and aggregation', async () => {
  const db = await PGlite.create();
  try {
    await db.exec(`
      create role anon; create role authenticated; create role service_role bypassrls;
      create schema auth; create table auth.users(id uuid primary key);
      create function auth.uid() returns uuid language sql stable as $$
        select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid
      $$;
      create function auth.jwt() returns jsonb language sql stable as $$
        select coalesce(nullif(current_setting('request.jwt.claims',true),'')::jsonb,'{}'::jsonb)
      $$;
      grant usage on schema auth to anon, authenticated;
      create publication supabase_realtime;
    `);
    await db.exec(await readFile(new URL('../supabase/migrations/202611300001_competition.sql', import.meta.url), 'utf8'));
    await db.exec(await readFile(new URL('../supabase/migrations/202611300002_calendar_code_admin.sql', import.meta.url), 'utf8'));
    await db.exec(await readFile(new URL('../supabase/migrations/202611300003_calendar_admin.sql', import.meta.url), 'utf8'));
    await db.exec(await readFile(new URL('../supabase/migrations/202612010001_calendar_pdf_options.sql', import.meta.url), 'utf8'));
    await db.exec(await readFile(new URL('../supabase/migrations/202612040001_hidden_city_bonus.sql', import.meta.url), 'utf8'));
    await db.exec(await readFile(new URL('../supabase/migrations/202612040002_museum_collections.sql', import.meta.url), 'utf8'));
    await db.exec(`create or replace function competition_private.clock() returns timestamptz language sql stable set search_path = '' as $$ select current_setting('pint.test_clock')::timestamptz $$;`);
    const clock = value => db.query("select set_config('pint.test_clock',$1,false)", [value]);
    const identity = async (index, role='authenticated') => {
      await db.exec('reset role; set role '+role);
      await db.query("select set_config('request.jwt.claim.sub',$1,false)",[users[index] ?? '']);
      await db.query("select set_config('request.jwt.claims','{}',false)");
    };
    const submit = (index, day, options = {}) => db.query('select public.submit_puzzle_result($1,$2,$3,$4,$5,$6,$7,$8) as response',
      [users[index], day, options.version ?? 1, options.hints ?? 0, options.mistakes ?? 0, options.attempts ?? 1, options.elapsed ?? 60_000, options.offline ?? false]);
    const results = await db.query('select * from competition_private.rules order by puzzle_day');
    assert.deepEqual(results.rows.map(rule => rule.puzzle_type), puzzleSchedule);
    for (const rule of results.rows) {
      const config = scoringRules[rule.puzzle_type];
      assert.equal(rule.target_ms, config.minutes * 60_000);
      assert.equal(rule.count_mistakes, Boolean(config.mistakes));
      assert.equal(rule.efficiency_step, config.step ?? 0);
      assert.deepEqual(rule.efficiency_bands, config.bands ?? null);
    }
    for (const id of users) await db.query('insert into auth.users values ($1)', [id]);
    await db.query('insert into public.profiles(id,display_name,player_slug) values ($1,\'Upasana\',\'upasana\'), ($2,\'Priya\',\'priya\')', users.slice(0,2));
    await identity(-1, 'service_role');
    assert.equal((await db.query("select id from public.profiles where player_slug = 'upasana'")).rows[0].id, users[0]);
    await assert.rejects(db.query('select display_name from public.profiles'), { code: '42501' });
    await identity(-1, 'anon');
    await assert.rejects(db.query('select public.get_leaderboard()'), { code: '42501' });
    await assert.rejects(db.query('select public.get_museum_collection()'), { code: '42501' });
    await identity(2);
    await assert.rejects(db.query('select public.begin_puzzle(1)'), { code: '42501' });
    await assert.rejects(db.query('select public.get_leaderboard()'), { code: '42501' });
    await identity(0);
    await assert.rejects(db.query("update public.profiles set player_slug = 'ramyani'"), { code: '42501' });
    await assert.rejects(db.query('delete from public.puzzle_results'), { code: '42501' });
    await assert.rejects(db.query('insert into public.puzzle_results default values'), { code: '42501' });
    await clock('2026-12-01T04:59:59Z');
    await assert.rejects(db.query('select public.begin_puzzle(1)'), { code: '22023' });
    assert.equal((await db.query('select public.get_leaderboard() as data')).rows[0].data.openDays, 0);
    await clock('2026-12-01T05:00:00Z');
    await db.query('select public.begin_puzzle(1)');
    await assert.rejects(db.query('select public.begin_puzzle(2)'), { code: '22023' });
    await clock('2026-12-25T17:00:00Z');
    await assert.rejects(submit(1, 1), { code: '42501' });
    await assert.rejects(submit(0, 2, { attempts: 2001 }), { code: '22023' });
    await assert.rejects(submit(0, 1, { attempts: 2, mistakes: 1 }), { code: '22023' });
    await assert.rejects(submit(0, 1, { hints: 33 }), { code: '22023' });
    await assert.rejects(submit(0, 1, { version: 2 }), { code: '22023' });
    await assert.rejects(submit(0, 25), { code: '22023' });
    const raced = await Promise.all([submit(0, 1, { attempts: 2, elapsed: 120_000 }), submit(0, 1, { attempts: 1, elapsed: 120_000 })]);
    assert.deepEqual(raced.map(r=>r.rows[0].response.duplicate), [false, true]);
    assert.deepEqual(raced.map(r=>r.rows[0].response.result.score), [97, 97]);
    assert.equal((await db.query('select revision from public.scoreboard_updates')).rows[0].revision, 1);
    await clock('2026-12-25T16:00:00Z');
    for (const day of [2, 6, 8, 18]) await db.query('select public.begin_puzzle($1)', [day]);
    await clock('2026-12-25T17:00:00Z');
    for (const [day, details] of [[2,{attempts:5,hints:1,mistakes:1,elapsed:360_000}], [6,{attempts:2,hints:3,mistakes:1,elapsed:180_000}], [8,{elapsed:1_440_000}], [18,{offline:true}]]) {
      const dto=(await submit(0,day,details)).rows[0].response.result;
      const local=calculateScore(puzzleSchedule[day-1],{status:'completed',attempts:details.attempts??1,hints:details.hints??0,mistakes:details.mistakes??0,elapsedMs:details.elapsed??60_000,offline:details.offline??false});
      assert.deepEqual({points:dto.score,accuracy:dto.accuracy_score,speed:dto.speed_score},local);
    }
    await clock('2026-12-25T17:00:01Z');
    await db.query('select public.begin_puzzle(4)');
    assert.equal((await submit(0,4,{elapsed:60_000})).rows[0].response.result.speed_score,0);
    await identity(1);
    assert.deepEqual((await db.query('select player_slug from public.profiles')).rows,[{player_slug:'priya'}]);
    assert.equal((await db.query('select * from public.puzzle_results')).rows.length,0);
    assert.equal((await submit(1,1)).rows[0].response.result.score,70);
    const {data: summary}=(await db.query('select public.get_leaderboard() as data')).rows[0];
    assert.equal(summary.players.length,5);
    assert.equal(summary.openDays,24);
    assert.equal(summary.players.find(row=>row.slug==='upasana').days.reduce((sum, day)=>sum+day.points,0),472);
    assert.deepEqual(Object.keys(summary.players.find(row=>row.slug==='priya').days[0]).sort(),['day','elapsedMs','hints','points']);
    const layout = {
      order: Array.from({ length: 24 }, (_, index) => 24 - index),
      crops: { 24: { x: .2, y: .75, zoom: 1.5 } },
      envelopeCrops: { 24: { x: .35, y: .5, zoom: 1.2, fit: 'contain' } },
      rewardCrops: { 24: { x: .55, y: .1, zoom: 1.1, fit: 'cover' } },
    };
    const caption = (friend, changes) => db.query('select public.save_calendar_captions($1,$2) as captions', [friend, changes]);
    const saveLayout = changes => db.query('select public.save_calendar_layout($1,$2) as layout', ['upasana', changes]);
    const savePdf = changes => db.query('select public.save_calendar_pdf_options($1,$2) as options', ['upasana', changes]);
    const claim = key => db.query("select set_config('request.jwt.claims',$1,false)", [JSON.stringify({ [key]: { pint_calendar_admin: true } })]);
    await assert.rejects(caption('priya', { 24: 'A new memory' }), { code: '42501' });
    await identity(2);
    await claim('user_metadata');
    await assert.rejects(db.query('select public.get_leaderboard()'), { code: '42501' });
    await assert.rejects(saveLayout(layout), { code: '42501' });
    await assert.rejects(savePdf({ 1: { photo: true, caption: false, theme: true } }), { code: '42501' });
    await claim('app_metadata');
    assert.deepEqual((await db.query('select public.get_leaderboard() as data')).rows[0].data, summary);
    assert.equal((await db.query('select revision from public.scoreboard_updates')).rows.length, 1);
    await assert.rejects(db.query('select public.begin_puzzle(1)'), { code: '42501' });
    await assert.rejects(submit(0, 1), { code: '42501' });
    assert.deepEqual((await db.query('select * from public.puzzle_results')).rows, []);
    await assert.rejects(caption('upasana', { 25: 'Outside December' }), { code: '22023' });
    await assert.rejects(caption('upasana', { 1: 'a'.repeat(81) }), { code: '22023' });
    await caption('upasana', { 24: 'A new memory' });
    assert.deepEqual((await caption('upasana', { 1: 'The first one' })).rows[0].captions, { 1: 'The first one', 24: 'A new memory' });
    await assert.rejects(saveLayout({ ...layout, order: layout.order.map(() => 1) }), { code: '22023' });
    await assert.rejects(saveLayout({ ...layout, crops: { 24: { x: .2, y: 'left', zoom: 1.5 } } }), { code: '22023' });
    assert.deepEqual((await saveLayout(layout)).rows[0].layout, layout);
    const pdfOptions = { 1: { photo: true, caption: true, theme: false } };
    await assert.rejects(savePdf({ 25: pdfOptions[1] }), { code: '22023' });
    await assert.rejects(savePdf({ 1: { ...pdfOptions[1], caption: 'true' } }), { code: '22023' });
    assert.deepEqual((await savePdf(pdfOptions)).rows[0].options, pdfOptions);
    await identity(1);
    assert.deepEqual((await db.query('select * from public.calendar_customizations')).rows, []);
    await identity(0);
    const { rows: [customization] } = await db.query('select * from public.calendar_customizations');
    assert.deepEqual(customization.layout, layout);
    assert.deepEqual(customization.captions, { 1: 'The first one', 24: 'A new memory' });
    assert.deepEqual(customization.pdf_options, pdfOptions);
    await assert.rejects(savePdf(pdfOptions), { code: '42501' });
    await assert.rejects(db.query("update public.calendar_customizations set layout = '{}'"), { code: '42501' });
    await identity(-1, 'anon');
    await assert.rejects(db.query('select * from public.calendar_customizations'), { code: '42501' });
    const solution = ['candle','mitten','mug','bell','star'];
    const award = order => db.query('select public.award_city_bonus($1::text[]) as data',[order]);
    await assert.rejects(award(solution), { code:'42501' });
    await identity(2);
    await claim('app_metadata');
    await assert.rejects(award(solution), { code:'42501' });
    await identity(0);
    await clock('2026-12-01T03:00:00Z');
    await assert.rejects(award(solution), { code:'22023' });
    await clock('2026-12-10T14:00:00Z');
    await assert.rejects(award([...solution].reverse()), { code:'22023' });
    const beforeBonus = await db.query('select revision from public.scoreboard_updates');
    const awards = await Promise.all([award(solution),award(solution)]);
    assert.deepEqual(awards.map(result=>result.rows[0].data),[{points:50,duplicate:false},{points:50,duplicate:true}]);
    assert.equal((await db.query('select revision from public.scoreboard_updates')).rows[0].revision,beforeBonus.rows[0].revision+1);
    assert.equal((await db.query('select public.get_leaderboard() as data')).rows[0].data.players[0].bonusPoints,undefined);
    await clock('2026-12-25T05:00:00Z');
    const final = (await db.query('select public.get_leaderboard() as data')).rows[0].data;
    assert.equal(final.finalScores,true);
    assert.equal(final.players.find(row=>row.slug==='upasana').bonusPoints,50);
    assert.equal(final.players.find(row=>row.slug==='priya').bonusPoints,0);
    assert.deepEqual(final.players.find(row=>row.slug==='upasana').days,summary.players.find(row=>row.slug==='upasana').days);
    await identity(1);
    await clock('2026-12-02T12:00:00Z');
    const galleries=(await db.query('select public.get_museum_collection() as data')).rows[0].data;
    assert.deepEqual(galleries.upasana,[{day:1,sourceDay:24},{day:2,sourceDay:23}]);
    assert.deepEqual(galleries.priya,[{day:1,sourceDay:null}]);
    assert.deepEqual((await db.query("select layout from public.calendar_customizations where friend='upasana'")).rows,[]);
    await db.exec('reset role');
    assert.equal((await db.query("select tablename from pg_publication_tables where pubname='supabase_realtime'")).rows[0].tablename,'scoreboard_updates');
    await db.exec(await readFile(new URL('../supabase/migrations/202612060001_city_gift_hunt.sql', import.meta.url), 'utf8'));
    const hunt = async () => (await db.query('select public.get_city_gift_hunt() as solved')).rows[0].solved;
    const solve = async (stop, answer=giftSolutions[stop-1]) =>
      (await db.query('select public.solve_city_gift($1,$2::text[]) as solved',[stop,answer])).rows[0].solved;
    const getBoard = async () => (await db.query('select public.get_leaderboard() as data')).rows[0].data;
    const playerBonus = async slug => (await getBoard()).players.find(row=>row.slug===slug).bonusPoints;
    await identity(-1,'anon');
    await assert.rejects(hunt(),{code:'42501'});
    await assert.rejects(solve(1),{code:'42501'});
    await identity(0);
    await claim('app_metadata');
    await assert.rejects(solve(2),{code:'42501'});
    await identity(0);
    assert.equal(await hunt(),1);
    await assert.rejects(award(solution),{code:'42501'});
    await assert.rejects(solve(3),{code:'22023'});
    await clock('2026-12-25T05:00:00Z');
    assert.equal(await playerBonus('upasana'),50);
    await assert.rejects(solve(2,['1:0','0:0','2:0','3:0','4:0','5:0']),{code:'22023'});
    assert.equal(await solve(2),2);
    assert.equal(await hunt(),2);
    assert.equal(await playerBonus('upasana'),50);
    const revisionBeforeHunt=(await db.query('select revision from public.scoreboard_updates')).rows[0].revision;
    assert.deepEqual(await Promise.all([solve(3),solve(3)]),[3,3]);
    assert.equal(await playerBonus('upasana'),bonusPoints);
    assert.equal((await db.query('select revision from public.scoreboard_updates')).rows[0].revision,revisionBeforeHunt+1);
    await identity(1);
    assert.equal(await hunt(),0);
    await clock('2026-12-01T04:59:59Z');
    await assert.rejects(solve(1),{code:'22023'});
    await clock('2026-12-02T12:00:00Z');
    assert.equal(await solve(1),1);
    assert.equal(await solve(2),2);
    assert.equal(await solve(3),3);
    assert.equal(await playerBonus('priya'),undefined);
    await clock('2026-12-24T04:59:59Z');
    const christmasEveBefore = await getBoard();
    assert.equal(christmasEveBefore.finalScores,false);
    assert.equal(christmasEveBefore.openDays,23);
    assert.equal(await playerBonus('priya'),undefined);
    await clock('2026-12-24T05:00:00Z');
    const christmasEve = await getBoard();
    assert.equal(christmasEve.finalScores,true);
    assert.equal(christmasEve.openDays,24);
    assert.equal(await playerBonus('priya'),bonusPoints);
    assert.deepEqual(christmasEve.players.map(player=>player.days),christmasEveBefore.players.map(player=>player.days));
    await assert.rejects(db.query('select * from competition_private.city_gift_hunt'),{code:'42501'});
  } finally { await db.close(); }
});
