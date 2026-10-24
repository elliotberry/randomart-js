# randomart-js

Generates a randomart image from a buffer or hexadecimal string, using the
"Drunken Bishop" algorithm that OpenSSH uses to visualize key fingerprints
(see [Drunken Bishop](http://www.dirk-loss.de/sshvis/drunken_bishop.pdf) by Dirk Loss et al.).

```
+-----------------+
|+=*++ .+= ...    |
|.OO=o+.*.o o .   |
|o=*.+.* o = o    |
|..o=.* . * + o   |
|   o*.o S o + .  |
|    .*=+.* + .  .|
|. E  .=B* X o. ..|
|.+.... oo* O ++. |
|..B=  . o.o *+=o |
+-----------------+
```

## Install

```sh
npm install randomart-js
```

Requires Node.js 18 or later. The package is an ES module and uses Node's `Buffer`.

## Usage

```js
import { render, renderToString } from 'randomart-js';

console.log(renderToString('deadbeef'));
// +-----------------+
// |                 |
// |                 |
// |                 |
// |                 |
// |        S        |
// |       . . .     |
// |        . . .    |
// |           .     |
// |         .++E    |
// +-----------------+

// A Buffer works too
renderToString(Buffer.from('deadbeef', 'hex'));

// Get the raw grid (array of rows of characters)
const grid = render('deadbeef');

// Get one grid per step of the walk
const steps = render('deadbeef', { trail: true });
```

`S` marks the start of the walk and `E` marks the end.

### API

- `renderToString(hash, options?)` returns the image as a string.
- `render(hash, options?)` returns a 2d array of characters. With `trail: true` it returns an
  array of grids, one per step, starting with a blank grid.
- `hexToBuffer`, `bufferToBinaryPairs`, `getWalk`, `walkToNumeric` and `gridToString` are exported
  helpers for working with the walk directly.

`hash` is a non-empty hex string or `Buffer`. Hex strings are parsed with `Buffer.from(str, 'hex')`,
which stops at the first invalid character (`'daddy'` is read as `'dadd'`). Inputs with an odd number
of bytes are padded with a leading zero byte.

### Options

| Option             | Default                                       | Description                                                                 |
| ------------------ | --------------------------------------------- | --------------------------------------------------------------------------- |
| `width`            | `17`                                          | Grid width. Must be a positive odd integer.                                 |
| `height`           | `9`                                           | Grid height. Must be a positive odd integer.                                |
| `values`           | `[' ', '.', 'o', '+', '=', '*', 'B', 'O', 'X', '@', '%', '&', '#', '/', '^']` | Characters used for how often a cell is visited. Single characters only.    |
| `negativeSpace`    | `' '`                                         | Character shown for cells that were never visited (`renderToString` only).  |
| `border`           | `true`                                        | Draw a border around the image (`renderToString` only).                     |
| `cornerCharacters` | `['+', '+', '+', '+']`                        | Top-left, top-right, bottom-left, bottom-right corners.                     |
| `trail`            | `false`                                       | Return every step of the walk (`render` only; ignored by `renderToString`). |

Invalid options throw a `TypeError` (or an `Error` for non-odd sizes).

## Development

```sh
npm test
```

## License

MIT
