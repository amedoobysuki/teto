let score = 0;

// 점수 규칙
function addPieceScore() {
  score += 25;
}

function addLineScore(lines) {
  if (lines === 1) score += 75;
  else if (lines === 2) score += 150;
  else if (lines === 3) score += 225;
  else if (lines === 4) score += 400;
}

function addTSpinScore(lines) {
  score += 200 * lines;
}

// UI
function drawScore(ctx) {
  ctx.fillStyle = "white";
  ctx.font = "20px Arial";
  ctx.fillText("Score: " + score, 10, 25);
}