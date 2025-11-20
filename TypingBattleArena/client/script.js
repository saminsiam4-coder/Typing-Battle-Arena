const socket = io();

const joinBox = document.getElementById("joinBox");
const battleBox = document.getElementById("battleBox");
const gameBox = document.getElementById("gameBox");

const usernameInput = document.getElementById("username");
const joinBtn = document.getElementById("joinBtn");
const statusP = document.getElementById("status");
const pairMsg = document.getElementById("pairMsg");
const opponentInfo = document.getElementById("opponentInfo");

const textToType = document.getElementById("textToType");
const typingArea = document.getElementById("typingArea");
const progressP = document.getElementById("progress");

joinBtn.onclick = () => {
  const username = usernameInput.value.trim() || "Player";
  socket.emit("joinLobby", username);
  statusP.textContent = "Joining lobby...";
};

socket.on("connect", () => {
  statusP.textContent = "Connected";
});

socket.on("lobbyStatus", () => {
  joinBox.classList.add("hidden");
  battleBox.classList.remove("hidden");
});

socket.on("paired", (data) => {
  pairMsg.textContent = "Opponent Found!";
  opponentInfo.textContent = "Opponent: " + data.opponent;
});

// Receive round start + text
socket.on("startRound", ({ text }) => {
  battleBox.classList.add("hidden");
  gameBox.classList.remove("hidden");

  textToType.textContent = text;
  typingArea.value = "";
  progressP.textContent = "Progress: 0%";

  typingArea.focus();
});

// Track typing progress locally
typingArea.addEventListener("input", () => {
  const target = textToType.textContent;
  const typed = typingArea.value;

  // Calculate simple progress %
  let progress = Math.min((typed.length / target.length) * 100, 100);
  progressP.textContent = "Progress: " + progress.toFixed(0) + "%";
});
//Full updated script.js//
/* socket already initialized above */

let roomId = null;
let targetText = "";
let typingStarted = false;

// ------------------ Join Room ------------------
function joinRoom() {
    roomId = document.getElementById("roomInput").value;

    if (!roomId) return alert("Enter a room ID!");

    socket.emit("joinRoom", roomId);
    alert("Joined Room: " + roomId);
}

// ------------------ Start Round ------------------
function startRound() {
    if (!roomId) return alert("Join a room first");

    const randomTexts = [
        "The quick brown fox jumps over the lazy dog.",
        "Typing Battle Arena tests your speed and accuracy.",
        "Socket.IO makes real-time apps easy to build.",
        "Both players get the same sentence in each round."
    ];

    targetText = randomTexts[Math.floor(Math.random() * randomTexts.length)];
    socket.emit("startRound", { roomId, text: targetText });
}

socket.on("roundText", (text) => {
    targetText = text;
    document.getElementById("roundText").innerText = text;

    const box = document.getElementById("typingBox");
    box.value = "";
    box.disabled = false;

    typingStarted = true;
    document.getElementById("winner").innerText = "";
});

// ------------------ Typing Progress ------------------
function handleTyping() {
    if (!typingStarted) return;

    const box = document.getElementById("typingBox");

    // Send percentage
    const progress = Math.min(
        (box.value.length / targetText.length) * 100,
        100
    );

    socket.emit("progress", { roomId, progress });

    // If finished
    if (box.value === targetText) {
        typingStarted = false;
        socket.emit("finished", { roomId });
    }
}

// Show opponent progress
socket.on("progress", ({ playerId, progress }) => {
    console.log(`${playerId} progress: ${progress}%`);
});

// ------------------ Winner ------------------
socket.on("announceWinner", (winnerId) => {
    document.getElementById("winner").innerText =
        "Winner: " + winnerId;
});
