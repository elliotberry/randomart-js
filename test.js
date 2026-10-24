import test from 'node:test';
import assert from 'node:assert/strict';
import {
  render,
  renderToString,
  hexToBuffer,
  gridToString,
  bufferToBinaryPairs,
  getWalk,
  walkToNumeric
} from './index.js';

const lines = (...rows) => rows.join('\n');

const HASH_A =
  '0dc42888c069d94ab5306b397169389f1783adfcc49596d4562dda46efa181fe7da5acb7cbc824d8db0b892c3047dea99cde0d6d293b700e3320bfb2b9eb0c5a';
const HASH_B =
  '0dc47788c069d94ab5306b397169389f1783adfcc49596d4562dda46efa181fe7da5acb7cbc824d8db0b892c3047dea99cde0d6d293b700e3320bfb2b9eb0c5a';

test('renderToString: 64-byte hash golden output', () => {
  assert.equal(
    renderToString(HASH_A),
    lines(
      '+-----------------+',
      '|+=*++ .+= ...    |',
      '|.OO=o+.*.o o .   |',
      '|o=*.+.* o = o    |',
      '|..o=.* . * + o   |',
      '|   o*.o S o + .  |',
      '|    .*=+.* + .  .|',
      '|. E  .=B* X o. ..|',
      '|.+.... oo* O ++. |',
      '|..B=  . o.o *+=o |',
      '+-----------------+'
    )
  );
});

test('renderToString: a small change in the hash changes the image', () => {
  assert.notEqual(renderToString(HASH_A), renderToString(HASH_B));
});

test('renderToString: short hash golden outputs', () => {
  assert.equal(
    renderToString('fffa'),
    lines(
      '+-----------------+',
      '|                 |',
      '|                 |',
      '|                 |',
      '|                 |',
      '|        S        |',
      '|         .       |',
      '|          .      |',
      '|           .     |',
      '|          .oE    |',
      '+-----------------+'
    )
  );
  assert.equal(
    renderToString('deadbeef'),
    lines(
      '+-----------------+',
      '|                 |',
      '|                 |',
      '|                 |',
      '|                 |',
      '|        S        |',
      '|       . . .     |',
      '|        . . .    |',
      '|           .     |',
      '|         .++E    |',
      '+-----------------+'
    )
  );
});

test('renderToString: accepts a Buffer equal to the hex string', () => {
  assert.equal(
    renderToString(Buffer.from('deadbeef', 'hex')),
    renderToString('deadbeef')
  );
});

test('renderToString: invalid hex characters are truncated by Buffer parsing', () => {
  assert.equal(renderToString('daddy'), renderToString('dadd'));
});

test('renderToString: odd-length buffers are padded with a leading zero byte', () => {
  assert.equal(renderToString('abc'), renderToString('00ab'));
});

test('renderToString: border can be disabled', () => {
  assert.equal(
    renderToString('deadbeef', { border: false }),
    lines(
      '                 ',
      '                 ',
      '                 ',
      '                 ',
      '        S        ',
      '       . . .     ',
      '        . . .    ',
      '           .     ',
      '         .++E    '
    )
  );
});

test('renderToString: custom size, negativeSpace and corner characters', () => {
  assert.equal(
    renderToString('deadbeef', {
      width: 5,
      height: 3,
      negativeSpace: '~',
      cornerCharacters: ['1', '2', '3', '4']
    }),
    lines('1-----2', '|~~~~~|', '|~~S..|', '|~o==E|', '3-----4')
  );
});

test('renderToString: custom values alphabet', () => {
  const out = renderToString('deadbeef', { values: [' ', 'a', 'b'] });
  assert.ok(out.includes('a a a'));
  assert.ok(!out.includes('.'));
});

test('renderToString: trail option is ignored and the final image is returned', () => {
  assert.equal(
    renderToString('deadbeef', { trail: true }),
    renderToString('deadbeef')
  );
});

test('render: returns a grid with start and end markers', () => {
  const grid = render('deadbeef');
  assert.equal(grid.length, 9);
  assert.equal(grid[0].length, 17);
  const flat = grid.flat();
  assert.equal(flat.filter(c => c === 'S').length, 1);
  assert.equal(flat.filter(c => c === 'E').length, 1);
  assert.equal(grid[4][8], 'S');
});

test('render: trail returns one grid per step plus the blank grid', () => {
  const grids = render('deadbeef', { trail: true });
  assert.equal(grids.length, 18);
  assert.ok(grids[0].every(row => row.every(c => c === ' ')));
  assert.deepEqual(grids[grids.length - 1], render('deadbeef'));
});

test('render: does not mutate previously returned grids', () => {
  const first = render('deadbeef');
  const snapshot = JSON.stringify(first);
  renderToString('deadbeef');
  render('deadbeef');
  assert.equal(JSON.stringify(first), snapshot);
});

test('hexToBuffer converts hex strings', () => {
  assert.deepEqual([...hexToBuffer('00ff10')], [0, 255, 16]);
});

test('bufferToBinaryPairs splits bytes into 2-bit pairs, least significant first', () => {
  // 0b11100100 -> '11','10','01','00' -> reversed
  assert.deepEqual(bufferToBinaryPairs(Buffer.from([0b11100100])), [
    '00',
    '01',
    '10',
    '11'
  ]);
});

test('getWalk starts in the centre and stays inside the grid', () => {
  const pairs = bufferToBinaryPairs(Buffer.from(HASH_A, 'hex'));
  const walk = getWalk(pairs, 17, 9);
  assert.deepEqual(walk[0], { x: 8, y: 4 });
  assert.equal(walk.length, pairs.length + 1);
  for (const { x, y } of walk) {
    assert.ok(x >= 0 && x < 17, `x out of range: ${x}`);
    assert.ok(y >= 0 && y < 9, `y out of range: ${y}`);
  }
});

test('walkToNumeric maps coordinates to row-major indices', () => {
  assert.deepEqual(
    walkToNumeric([{ x: 0, y: 0 }, { x: 2, y: 1 }], 17, 9),
    [0, 19]
  );
});

test('gridToString formats a matrix', () => {
  assert.equal(gridToString([['a', 'b'], ['c', 'd']]), '[a][b]\n[c][d]');
});

test('validation: hash', () => {
  assert.throws(() => renderToString(''), TypeError);
  assert.throws(() => renderToString(Buffer.alloc(0)), TypeError);
  assert.throws(() => renderToString(123), TypeError);
  assert.throws(() => renderToString(undefined), TypeError);
});

test('validation: options', () => {
  assert.throws(() => renderToString('ab', { height: '9' }), TypeError);
  assert.throws(() => renderToString('ab', { width: '17' }), TypeError);
  assert.throws(() => renderToString('ab', { trail: 'yes' }), TypeError);
  assert.throws(() => renderToString('ab', { values: 'abc' }), TypeError);
  assert.throws(() => renderToString('ab', { values: ['ab'] }), TypeError);
  assert.throws(() => renderToString('ab', { height: 8 }), /odd/);
  assert.throws(() => renderToString('ab', { width: 16 }), /odd/);
});

test('validation: new option checks', () => {
  for (const size of [0, -3, 4.5, NaN, Infinity]) {
    assert.throws(() => renderToString('ab', { width: size }), /positive odd/, `width ${size}`);
    assert.throws(() => renderToString('ab', { height: size }), /positive odd/, `height ${size}`);
  }
  assert.throws(() => renderToString('ab', { negativeSpace: '' }), TypeError);
  assert.throws(() => renderToString('ab', { negativeSpace: 'ab' }), TypeError);
  assert.throws(() => renderToString('ab', { cornerCharacters: ['+'] }), TypeError);
  assert.throws(() => renderToString('ab', { cornerCharacters: '++++' }), TypeError);
  assert.throws(() => renderToString('ab', { cornerCharacters: ['+', '+', '+', '++'] }), TypeError);
});

test('validation: error messages are well formed', () => {
  assert.throws(() => renderToString('ab', { values: 'abc' }), /must be an array/);
});

test('degenerate 1-wide and 1-tall grids render without crashing', () => {
  assert.equal(renderToString('deadbeef', { width: 1, height: 1 }), lines('+-+', '|E|', '+-+'));
  assert.equal(renderToString('deadbeef', { width: 5, height: 1 }), lines('+-----+', '| oS*E|', '+-----+'));
});
