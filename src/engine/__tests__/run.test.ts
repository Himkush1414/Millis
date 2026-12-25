import { canRevive, createRun, runReducer, type RunState } from '../run';

const play = (s: RunState) => runReducer(s, { type: 'begin' });

describe('run state machine', () => {
  it('counts successes and clears at the target', () => {
    let s = play(createRun(1, 3));
    s = runReducer(s, { type: 'success', rt: 300 });
    s = runReducer(s, { type: 'success', rt: 250 });
    expect(s.phase).toBe('playing');
    s = runReducer(s, { type: 'success' });
    expect(s.phase).toBe('cleared');
    expect(s.levelsCleared).toBe(1);
    expect(s.levelRts).toEqual([300, 250]);
  });

  it('ignores successes outside of play', () => {
    const s = createRun(1, 3);
    expect(runReducer(s, { type: 'success', rt: 100 })).toBe(s);
  });

  it('any mistake ends play', () => {
    const s = runReducer(play(createRun(4, 10)), { type: 'fail', fail: { reason: 'Tapped a bomb' } });
    expect(s.phase).toBe('failed');
    expect(s.fail?.reason).toBe('Tapped a bomb');
  });

  it('allows exactly one revive per run and keeps progress', () => {
    let s = play(createRun(2, 10));
    s = runReducer(s, { type: 'success', rt: 400 });
    s = runReducer(s, { type: 'fail', fail: { reason: 'x' } });
    expect(canRevive(s, 1)).toBe(true);
    expect(canRevive(s, 0)).toBe(false);
    s = runReducer(s, { type: 'revive' });
    expect(s.phase).toBe('reviving');
    const mount = s.mountKey;
    s = runReducer(s, { type: 'resume' });
    expect(s.phase).toBe('playing');
    expect(s.progress).toBe(1);
    expect(s.mountKey).toBe(mount + 1);
    s = runReducer(s, { type: 'fail', fail: { reason: 'y' } });
    expect(canRevive(s, 5)).toBe(false);
    expect(runReducer(s, { type: 'revive' }).phase).toBe('failed');
    expect(runReducer(s, { type: 'giveUp' }).phase).toBe('over');
  });

  it('a forgiven mistake keeps the hits and is forgotten on the next level', () => {
    let s = play(createRun(3, 2));
    s = runReducer(s, { type: 'success' });
    s = runReducer(s, { type: 'slip' });
    expect(s).toMatchObject({ phase: 'playing', progress: 1, slips: 1 });
    s = runReducer(s, { type: 'success' });
    expect(runReducer(s, { type: 'slip' }).slips).toBe(1); // too late: the level is over
    expect(runReducer(s, { type: 'advance', target: 5 }).slips).toBe(0);
  });

  it('advances to the next level with a fresh target', () => {
    let s = play(createRun(7, 1));
    s = runReducer(s, { type: 'success', rt: 200 });
    s = runReducer(s, { type: 'advance', target: 11 });
    expect(s.level).toBe(8);
    expect(s.target).toBe(11);
    expect(s.progress).toBe(0);
    expect(s.phase).toBe('intro');
    expect(s.runRts).toEqual([200]);
  });

  it('completes after level 50', () => {
    let s = play(createRun(50, 1));
    s = runReducer(s, { type: 'success' });
    s = runReducer(s, { type: 'advance', target: 1 });
    expect(s.phase).toBe('complete');
  });
});
