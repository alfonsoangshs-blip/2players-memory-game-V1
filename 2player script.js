const symbols = ["🐶", "🐱", "🦊", "🐸", "🐼", "🦁", "🐵", "🐙", "🐰", "🐨", "🐯", "🐧"];
const difficultySettings = {
  easy: { pairs: 6, columns: 3, seconds: 90 },
  medium: { pairs: 8, columns: 4, seconds: 70 },
  hard: { pairs: 12, columns: 4, seconds: 50 }
};
const board = document.getElementById("board");
const movesText = document.getElementById("moves");
const timeText = document.getElementById("time");
const message = document.getElementById("message");
const difficultySelect = document.getElementById("difficulty");
const menuScreen = document.getElementById("menu-screen");
const gameScreen = document.getElementById("game-screen");
const resultScreen = document.getElementById("result-screen");
const playerNamesInputs = [
  document.getElementById("player-one-name"),
  document.getElementById("player-two-name")
];
const playerNamesLabels = [
  document.getElementById("player-one-label"),
  document.getElementById("player-two-label")
];
const playerScoreTexts = [
  document.getElementById("player-one-score"),
  document.getElementById("player-two-score")
];
const playerPanels = [
  document.getElementById("player-one-panel"),
  document.getElementById("player-two-panel")
];
const currentPlayerText = document.getElementById("current-player");
const resultKicker = document.getElementById("result-kicker");
const resultTitle = document.getElementById("result-title");
const resultDetails = document.getElementById("result-details");

let firstCard = null;
let lockBoard = false;
let moves = 0;
let playerScores = [0, 0];
let playerNames = ["Player 1", "Player 2"];
let currentPlayer = 0;
let matches = 0;
let mismatchTimeout = null;
let timerInterval = null;
let timeRemaining = 0;
let resultTimeout = null;
let gameOver = false;

function shuffle(array) {
  for (let index = array.length - 1; index > 0; index--) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [array[index], array[randomIndex]] = [array[randomIndex], array[index]];
  }
  return array;
}

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return minutes + ":" + String(remainingSeconds).padStart(2, "0");
}

function stopTimers() {
  if (timerInterval !== null) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
  if (mismatchTimeout !== null) {
    clearTimeout(mismatchTimeout);
    mismatchTimeout = null;
  }
  if (resultTimeout !== null) {
    clearTimeout(resultTimeout);
    resultTimeout = null;
  }
}

function updateScores() {
  playerScoreTexts.forEach((scoreText, index) => {
    scoreText.textContent = playerScores[index];
  });
}

function updateTurn() {
  currentPlayerText.textContent = playerNames[currentPlayer];
  playerPanels.forEach((panel, index) => {
    panel.classList.toggle("active-player", index === currentPlayer);
  });
}

function endGame(timeExpired) {
  stopTimers();
  gameOver = true;
  const cards = board.querySelectorAll(".card");
  cards.forEach((card) => {
    if (timeExpired) {
      card.classList.add("flipped");
    }
    card.disabled = true;
  });

  const winner = playerScores[0] === playerScores[1]
    ? -1
    : playerScores[0] > playerScores[1] ? 0 : 1;
  resultKicker.textContent = timeExpired ? "Time ran out" : "All pairs matched";
  resultTitle.textContent = winner === -1 ? "It's a Draw!" : playerNames[winner] + " Wins!";
  resultDetails.textContent = playerNames[0] + ": " + playerScores[0] + " points · "
    + playerNames[1] + ": " + playerScores[1] + " points.";

  const showResultScreen = () => {
    gameScreen.hidden = true;
    resultScreen.hidden = false;
    resultTimeout = null;
  };

  if (timeExpired) {
    resultTimeout = setTimeout(showResultScreen, 2000);
  } else {
    showResultScreen();
  }
}

function startGame() {
  const difficulty = difficultySettings[difficultySelect.value];
  stopTimers();

  board.innerHTML = "";
  board.style.setProperty("--columns", difficulty.columns);
  message.textContent = "";
  firstCard = null;
  lockBoard = false;
  moves = 0;
  playerScores = [0, 0];
  playerNames = playerNamesInputs.map((input, index) => (
    input.value.trim() || "Player " + (index + 1)
  ));
  currentPlayer = 0;
  matches = 0;
  gameOver = false;
  timeRemaining = difficulty.seconds;
  movesText.textContent = moves;
  playerNamesLabels.forEach((label, index) => {
    label.textContent = playerNames[index];
  });
  updateScores();
  updateTurn();
  timeText.textContent = formatTime(timeRemaining);

  const gameSymbols = symbols.slice(0, difficulty.pairs);
  shuffle([...gameSymbols, ...gameSymbols]).forEach((symbol) => {
    const card = document.createElement("button");
    card.className = "card";
    card.type = "button";
    card.dataset.symbol = symbol;
    card.setAttribute("aria-label", "Hidden memory card");
    card.setAttribute("aria-pressed", "false");
    card.innerHTML = '<span class="face">' + symbol + "</span>";
    card.addEventListener("click", () => flipCard(card));
    board.appendChild(card);
  });

  timerInterval = setInterval(() => {
    timeRemaining--;
    timeText.textContent = formatTime(timeRemaining);
    if (timeRemaining <= 0) {
      timeRemaining = 0;
      timeText.textContent = formatTime(timeRemaining);
      endGame(true);
    }
  }, 1000);
}

function flipCard(card) {
  if (gameOver || lockBoard) return;
  if (card === firstCard) return;
  if (card.classList.contains("matched")) return;

  card.classList.add("flipped");
  card.setAttribute("aria-pressed", "true");
  card.setAttribute("aria-label", "Revealed card");

  if (!firstCard) {
    firstCard = card;
    return;
  }

  moves++;
  movesText.textContent = moves;

  if (firstCard.dataset.symbol === card.dataset.symbol) {
    firstCard.classList.add("matched");
    card.classList.add("matched");
    firstCard.setAttribute("aria-label", "Matched card");
    card.setAttribute("aria-label", "Matched card");
    firstCard.disabled = true;
    card.disabled = true;
    matches++;
    playerScores[currentPlayer] += 125;
    updateScores();
    firstCard = null;
    if (matches === difficultySettings[difficultySelect.value].pairs) {
      endGame(false);
    }
  } else {
    lockBoard = true;
    playerScores[currentPlayer] = Math.max(0, playerScores[currentPlayer] - 25);
    updateScores();
    mismatchTimeout = setTimeout(() => {
      firstCard.classList.remove("flipped");
      card.classList.remove("flipped");
      firstCard.setAttribute("aria-pressed", "false");
      card.setAttribute("aria-pressed", "false");
      firstCard.setAttribute("aria-label", "Hidden memory card");
      card.setAttribute("aria-label", "Hidden memory card");
      firstCard = null;
      lockBoard = false;
      currentPlayer = 1 - currentPlayer;
      updateTurn();
      mismatchTimeout = null;
    }, 800);
  }
}

document.getElementById("start-game").addEventListener("click", () => {
  startGame();
  menuScreen.hidden = true;
  resultScreen.hidden = true;
  gameScreen.hidden = false;
});

document.getElementById("restart").addEventListener("click", startGame);
document.getElementById("play-again").addEventListener("click", () => {
  startGame();
  resultScreen.hidden = true;
  gameScreen.hidden = false;
});
document.getElementById("result-menu").addEventListener("click", () => {
  resultScreen.hidden = true;
  menuScreen.hidden = false;
});
document.getElementById("back-to-menu").addEventListener("click", () => {
  stopTimers();
  gameOver = true;
  gameScreen.hidden = true;
  resultScreen.hidden = true;
  menuScreen.hidden = false;
});