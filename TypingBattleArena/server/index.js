// server/index.js
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

// create express app (guard against redeclaration if file is concatenated/run twice)
if (!global.__typingBattleApp) {
  global.__typingBattleApp = express();
}
const app = global.__typingBattleApp || (global.__typingBattleApp = express());
const server = http.createServer(app);
const io = new Server(server);

// Serve static client files
app.use(express.static(path.join(__dirname, '..', 'client')));

const PORT = process.env.PORT || 3000;

// Simple waiting queue / pairing
let waiting = []; // array of sockets waiting to be paired
let roomCount = 0;

io.on('connection', (socket) => {
  console.log('Socket connected:', socket.id);

  socket.on('joinLobby', (username) => {
    socket.data.username = username || 'Anonymous';
    console.log(`User joined lobby: ${socket.data.username} (${socket.id})`);

    // Put into waiting list
    waiting.push(socket);

    // Notify client they are waiting
    socket.emit('lobbyStatus', { status: 'waiting' });

    // Try to pair if there are at least two waiting sockets
    if (waiting.length >= 2) {
      const a = waiting.shift();
      const b = waiting.shift();

      // create unique room name
      roomCount += 1;
      const roomName = `room-${roomCount}`;

      // Join both sockets to the room
      a.join(roomName);
      b.join(roomName);

      console.log(`Paired ${a.data.username} and ${b.data.username} into ${roomName}`);

      // Inform both clients they were paired and send room info + opponent name
      io.to(a.id).emit('paired', { room: roomName, opponent: b.data.username });
      io.to(b.id).emit('paired', { room: roomName, opponent: a.data.username });
    }
  });

  socket.on('disconnect', () => {
    console.log('Socket disconnected:', socket.id);
    // remove socket from waiting if present
    waiting = waiting.filter(s => s.id !== socket.id);
  });
});

server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
io.on("connection", (socket) => {
    console.log("A player connected:", socket.id);

    // When a room is created/joined
    socket.on("joinRoom", (roomId) => {
        socket.join(roomId);
        console.log(socket.id, "joined", roomId);
    });

    // Start round event
    socket.on("startRound", ({ roomId, text }) => {
        io.to(roomId).emit("roundText", text);
    });

    // Send typing progress
    socket.on("progress", ({ roomId, progress }) => {
        socket.to(roomId).emit("progress", { playerId: socket.id, progress });
    });

    // When someone finishes
    socket.on("finished", ({ roomId }) => {
        io.to(roomId).emit("announceWinner", socket.id);
    });
});
