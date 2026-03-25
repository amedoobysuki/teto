// 문제점 : 반시계로 t spin 안됨 
// 추가할거 : 넥스트, 효과음, 게임오버

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const COLS = 10;
const ROWS = 20;
const BLOCK = 30;

let board = Array.from({ length: ROWS }, () => Array(COLS).fill(0));

let lastRotate = false;

let dropCounter = 0;
let dropInterval = 500;
let lastTime = 0;

let lockDelay = 300;
let lockTimer = 0;
let isTouchingGround = false;

// DAS / ARR
let DAS = 120;
let ARR = 40;
let moveDir = 0;
let moveTime = 0;
let moveStarted = false;

const keys = {};
const justPressed = {};

let holdPiece = null;
let canHold = true;

const SHAPES = {
  I: [[1,1,1,1]],
  O: [[1,1],[1,1]],
  T: [[0,1,0],[1,1,1]],
  S: [[0,1,1],[1,1,0]],
  Z: [[1,1,0],[0,1,1]],
  J: [[1,0,0],[1,1,1]],
  L: [[0,0,1],[1,1,1]]
};

const COLORS = {
  I: "cyan",
  O: "yellow",
  T: "purple",
  S: "green",
  Z: "red",
  J: "blue",
  L: "orange"
};

function randomPiece() {
  const types = Object.keys(SHAPES);
  const type = types[Math.floor(Math.random() * types.length)];
  return { shape: SHAPES[type], type, x: 3, y: 0 };
}

let piece = randomPiece();

function drawBlock(x, y, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x * BLOCK, y * BLOCK, BLOCK, BLOCK);
  ctx.strokeStyle = "black";
  ctx.strokeRect(x * BLOCK, y * BLOCK, BLOCK, BLOCK);
}

function collide(px, py, shape) {
  for (let y = 0; y < shape.length; y++) {
    for (let x = 0; x < shape[y].length; x++) {
      if (shape[y][x]) {
        let nx = px + x;
        let ny = py + y;
        if (nx < 0 || nx >= COLS || ny >= ROWS) return true;
        if (ny >= 0 && board[ny][nx]) return true;
      }
    }
  }
  return false;
}

function merge() {
  piece.shape.forEach((row, y) => {
    row.forEach((v, x) => {
      if (v) board[piece.y + y][piece.x + x] = COLORS[piece.type];
    });
  });
}

function clearLines() { 
  let lines = 0;

  for (let y = ROWS - 1; y >= 0; y--) {
    if (board[y].every(v => v)) {
      board.splice(y, 1);
      board.unshift(Array(COLS).fill(0));
      y++;
      lines++;
    }
  }

  return lines;
}
  function isTSpin() {
  if (piece.type !== "T" || !lastRotate) return false;

  let count = 0;

  const corners = [
    [0, 0],
    [2, 0],
    [0, 2],
    [2, 2]
  ];

  corners.forEach(([dx, dy]) => {
    let x = piece.x + dx;
    let y = piece.y + dy;

    if (
      x < 0 || x >= COLS ||
      y < 0 || y >= ROWS ||
      board[y][x]
    ) {
      count++;
    }
  });

  return count >= 3;
  }


function rotateCW(shape) {
  return shape[0].map((_, i) =>
    shape.map(row => row[i]).reverse()
  );
}

function rotateCCW(shape) {
  return shape[0].map((_, i) =>
    shape.map(row => row[row.length - 1 - i])
  );
}

function tryRotate(rotated) {
  if (!collide(piece.x, piece.y, rotated)) {
    piece.shape = rotated;
    return;
  }

  const offsets = [-1, 1, -2, 2];
  for (let o of offsets) {
    if (!collide(piece.x + o, piece.y, rotated)) {
      piece.x += o;
      piece.shape = rotated;
      return;
    }
  }
}

function hardDrop() {
  while (!collide(piece.x, piece.y + 1, piece.shape)) {
    piece.y++;
  }
  lockPiece();
}

function hold() {
  if (!canHold) return;

  if (!holdPiece) {
    holdPiece = { shape: piece.shape, type: piece.type };
    piece = randomPiece();
  } else {
    let temp = { shape: piece.shape, type: piece.type };
    piece = { shape: holdPiece.shape, type: holdPiece.type, x: 3, y: 0 };
    holdPiece = temp;
  }

  piece.x = 3;
  piece.y = 0;
  canHold = false;
}

function lockPiece() {
  merge();

  let lines = clearLines();
  let tspin = isTSpin();

  addPieceScore();

  if (lines > 0) {
    if (tspin) {
      addTSpinScore(lines);
    } else {
      addLineScore(lines);
    }
  }

  lastRotate = false;

  piece = randomPiece();
  canHold = true;
}

function handleHorizontal(delta) {
  let dir = 0;
  if (keys["ArrowLeft"]) dir = -1;
  else if (keys["ArrowRight"]) dir = 1;

  if (dir !== moveDir) {
    moveDir = dir;
    moveTime = 0;
    moveStarted = false;

    if (dir !== 0 && !collide(piece.x + dir, piece.y, piece.shape)) {
      piece.x += dir;
    }
    return;
  }

  if (dir === 0) return;

  moveTime += delta;

  if (!moveStarted) {
    if (moveTime > DAS) {
      moveTime = 0;
      moveStarted = true;
    }
  } else {
    if (moveTime > ARR) {
      moveTime = 0;
      if (!collide(piece.x + dir, piece.y, piece.shape)) {
        piece.x += dir;
      }
    }
  }
}

function handleInput(delta) {
  handleHorizontal(delta);

  if (keys["ArrowDown"] && !collide(piece.x, piece.y + 1, piece.shape)) {
    piece.y++;
  }

  if (justPressed["ArrowUp"]) {
  tryRotate(rotateCW(piece.shape));
  if (piece.type === "T") lastRotate = true;
}

if (justPressed["z"]) {
  tryRotate(rotateCCW(piece.shape));
  if (piece.type === "T") lastRotate = true;
}

  if (justPressed[" "]) hardDrop();
  if (justPressed["c"]) hold();

  if (collide(piece.x, piece.y + 1, piece.shape)) {
    isTouchingGround = true;
  } else {
    isTouchingGround = false;
  }

  if (isTouchingGround && (moveDir !== 0 || justPressed["ArrowUp"] || justPressed["z"])) {
    lockTimer = 0;
  }

  for (let k in justPressed) justPressed[k] = false;
  
  if (moveDir !== 0 || keys["ArrowDown"]) {
  lastRotate = false;
}
}

function getGhostY() {
  let y = piece.y;
  while (!collide(piece.x, y + 1, piece.shape)) y++;
  return y;
}

function drawGhost() {
  let gy = getGhostY();
  ctx.globalAlpha = 0.3;

  piece.shape.forEach((row, dy) => {
    row.forEach((v, dx) => {
      if (v) drawBlock(piece.x + dx, gy + dy, COLORS[piece.type]);
    });
  });

  ctx.globalAlpha = 1;
}

function drawBoard() {
  board.forEach((row, y) => {
    row.forEach((v, x) => {
      if (v) drawBlock(x, y, v);
    });
  });
}

function drawPiece() {
  piece.shape.forEach((row, dy) => {
    row.forEach((v, dx) => {
      if (v) drawBlock(piece.x + dx, piece.y + dy, COLORS[piece.type]);
    });
  });
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawBoard();
  drawGhost();
  drawPiece();
  drawScore(ctx);
}

function gameLoop(time = 0) {
  const delta = time - lastTime;
  lastTime = time;

  handleInput(delta);

  dropCounter += delta;
  if (dropCounter > dropInterval) {
    piece.y++;

    if (collide(piece.x, piece.y, piece.shape)) {
      piece.y--;
      isTouchingGround = true;
    } else {
      isTouchingGround = false;
      lockTimer = 0;
    }

    dropCounter = 0;
  }

  if (isTouchingGround) {
    lockTimer += delta;
    if (lockTimer > lockDelay) {
      lockPiece();
      lockTimer = 0;
      isTouchingGround = false;
    }
  }

  draw();
  requestAnimationFrame(gameLoop);
}

document.addEventListener("keydown", (e) => {
  if (!keys[e.key]) justPressed[e.key] = true;
  keys[e.key] = true;
});

document.addEventListener("keyup", (e) => {
  keys[e.key] = false;
});

gameLoop();