// Immutably sets grid[y][x] = value, returning a new grid
const setCell = (grid, y, x, value) =>
  grid.map((row, rowIdx) =>
    rowIdx === y ? row.map((cell, colIdx) => (colIdx === x ? value : cell)) : row
  );

const isSingleChar = value => typeof value === 'string' && [...value].length === 1;

const isPositiveOddInteger = value =>
  Number.isInteger(value) && value > 0 && value % 2 === 1;

// Converts a hex string to a buffer.
// Note: Buffer parsing stops at the first invalid hex character, so
// 'daddy' is read as 'dadd'.
const hexToBuffer = str => Buffer.from(str, 'hex');

const defaultOptions = {
  height: 9,
  width: 17,
  trail: false,
  values: [
    ' ', '.', 'o', '+', '=', '*', 'B', 'O', 'X', '@', '%', '&', '#', '/', '^'
  ],
  negativeSpace: ' ',
  border: true,
  cornerCharacters: ['+', '+', '+', '+']
};

// Validates the hash and options, returning a normalized { hash, options }
const processOptions = (userProvidedHash, userProvidedOptions = {}) => {
  const options = { ...defaultOptions, ...userProvidedOptions };

  if (
    !(userProvidedHash instanceof Buffer || typeof userProvidedHash === 'string') ||
    userProvidedHash.length === 0
  ) {
    throw new TypeError('You must pass in a non-zero length hash or string');
  }
  if (typeof options.height !== 'number' || typeof options.width !== 'number') {
    throw new TypeError('The height and width options must be numbers');
  }
  if (typeof options.trail !== 'boolean') {
    throw new TypeError('The trail option must be a boolean');
  }
  if (!Array.isArray(options.values) || !options.values.every(isSingleChar)) {
    throw new TypeError('The values option must be an array of single character strings');
  }
  if (!isSingleChar(options.negativeSpace)) {
    throw new TypeError('The negativeSpace option must be a single character string');
  }
  if (
    !Array.isArray(options.cornerCharacters) ||
    options.cornerCharacters.length !== 4 ||
    !options.cornerCharacters.every(isSingleChar)
  ) {
    throw new TypeError('The cornerCharacters option must be an array of four single character strings');
  }
  if (!isPositiveOddInteger(options.height) || !isPositiveOddInteger(options.width)) {
    throw new Error('The height and width options must be positive odd integers');
  }

  let hash = typeof userProvidedHash === 'string'
    ? hexToBuffer(userProvidedHash)
    : userProvidedHash;
  if (hash.length % 2 !== 0) {
    hash = Buffer.concat([Buffer.alloc(1, 0), hash]);
  }
  return { hash, options };
};

// Renders the grid(s) from an already validated hash and options
const renderGrid = (hash, { height, width, trail, values }) => {
  const walk = getWalk(bufferToBinaryPairs(hash), width, height);
  const grid = Array.from({ length: height }, () => Array(width).fill(' '));
  const updateGrid = gridReducer(values);

  return trail
    ? walk.reduce(
      (grids, coord, idx, steps) =>
        grids.concat([updateGrid(grids[grids.length - 1], coord, idx, steps)]),
      [grid]
    )
    : walk.reduce(updateGrid, grid);
};

// Renders the randomart image from a given hash.
// Returns a grid (2d array), or an array of grids (one per step) if `trail` is set.
const render = (hashProvided, optionsProvided = {}) => {
  const { hash, options } = processOptions(hashProvided, optionsProvided);
  return renderGrid(hash, options);
};

// Renders the randomart image as a string. The `trail` option is ignored.
const renderToString = (hashProvided, optionsProvided = {}) => {
  const { hash, options } = processOptions(hashProvided, optionsProvided);
  const grid = renderGrid(hash, { ...options, trail: false });

  const rows = grid.map(line =>
    line
      .map(value => (value === ' ' ? options.negativeSpace : value))
      .join('')
  );

  if (!options.border) {
    return rows.join('\n');
  }

  const [topLeft, topRight, bottomLeft, bottomRight] = options.cornerCharacters;
  const bar = '-'.repeat(options.width);
  return [
    `${topLeft}${bar}${topRight}`,
    ...rows.map(row => `|${row}|`),
    `${bottomLeft}${bar}${bottomRight}`
  ].join('\n');
};

// The reducer for converting the walk into the grid
const gridReducer = values => (grid, coord, idx, walk) => {
  if (idx === walk.length - 1) {
    return setCell(setCell(grid, walk[0].y, walk[0].x, 'S'), coord.y, coord.x, 'E');
  }
  const newValue = values[(values.indexOf(grid[coord.y][coord.x]) + 1) % values.length];
  return setCell(grid, coord.y, coord.x, newValue);
};

// Pretty prints a 2d array (matrix)
const gridToString = grid =>
  grid.map(line => `[${line.join('][')}]`).join('\n');

// Converts a buffer to a binary pairs array
const bufferToBinaryPairs = buffer =>
  [...buffer].flatMap(value =>
    value.toString(2).padStart(8, '0').match(/../g).reverse()
  );

// Each 2-bit pair moves the bishop one step diagonally
const moves = {
  '00': { dx: -1, dy: -1 },
  '01': { dx: 1, dy: -1 },
  '10': { dx: -1, dy: 1 },
  '11': { dx: 1, dy: 1 }
};

const clamp = (value, max) => Math.min(Math.max(value, 0), max);

// Gets the walk from a set of pairs and the box's height and width.
// A move that would leave the box is clamped on that axis, so the bishop
// slides along walls and stays in place in corners.
const getWalk = (pairs, width, height) => {
  const walk = [{ x: (width - 1) / 2, y: (height - 1) / 2 }];

  for (const pair of pairs) {
    const { x, y } = walk[walk.length - 1];
    const { dx, dy } = moves[pair];
    walk.push({ x: clamp(x + dx, width - 1), y: clamp(y + dy, height - 1) });
  }

  return walk;
};

// Converts the walk into the numeric format found in the drunken bishop paper
const walkToNumeric = (walk, width, height) =>
  walk.map(({ y, x }) => y * width + x);

export {
  render,
  renderToString,
  hexToBuffer,
  gridToString,
  bufferToBinaryPairs,
  getWalk,
  walkToNumeric
};
