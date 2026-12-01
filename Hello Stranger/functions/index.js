const functions = require('firebase-functions');
const admin = require('firebase-admin');

admin.initializeApp();
const db = admin.firestore();

// Game Constants
const GAME_WIDTH = 500;
const GAME_HEIGHT = 300;
const PADDLE_WIDTH = 60;
const PADDLE_HEIGHT = 10;
const INITIAL_BALL_RADIUS = 8;
const MAX_SPEED = 10;
const MIN_BALL_RADIUS = 3;

// A helper function to create a new ball state
function newBall() {
    const randomAngle = Math.random() * Math.PI / 2 + Math.PI / 4;
    const dx = Math.cos(randomAngle);
    const dy = Math.sin(randomAngle);
    return {
        x: GAME_WIDTH / 2,
        y: GAME_HEIGHT / 2,
        dx: Math.random() > 0.5 ? dx : -dx,
        dy: Math.random() > 0.5 ? dy : -dy,
        r: INITIAL_BALL_RADIUS,
        speed: 2,
        hits: 0,
    };
}

exports.runGameLogic = functions.https.onCall(async (data, context) => {
    const { roomId, userId } = data;
    const roomRef = db.collection('rooms').doc(roomId);

    return db.runTransaction(async (transaction) => {
        const roomDoc = await transaction.get(roomRef);
        if (!roomDoc.exists) return { success: false, message: 'Room not found' };

        const roomData = roomDoc.data();
        const game = roomData.game;
        if (!game) return { success: false, message: 'No game in this room' };

        const { ball, paddles, scores } = game;
        const participants = roomData.participants;
        const isHost = participants[0] === userId;

        if (!isHost) return { success: false, message: 'Not host' };

        // Update ball position
        ball.x += ball.dx * ball.speed;
        ball.y += ball.dy * ball.speed;

        // Wall collision (left/right)
        if (ball.x - ball.r <= 0 || ball.x + ball.r >= GAME_WIDTH) {
            ball.dx *= -1;
        }

        // Paddle collision (Top and Bottom)
        const myPaddleX = paddles[participants[0]];
        const opponentPaddleX = paddles[participants[1]];
        const myPaddleY = GAME_HEIGHT - PADDLE_HEIGHT - 10;
        const opponentPaddleY = 10;

        // Host (bottom paddle) collision
        if (
            ball.y + ball.r >= myPaddleY &&
            ball.x > myPaddleX &&
            ball.x < myPaddleX + PADDLE_WIDTH
        ) {
            ball.y = myPaddleY - ball.r;
            ball.dy *= -1;
            ball.hits++;
            ball.speed = Math.min(MAX_SPEED, ball.speed + 0.5 * (ball.hits * 0.1));
            ball.r = Math.max(MIN_BALL_RADIUS, ball.r - 0.2);
        }

        // Opponent (top paddle) collision
        if (
            ball.y - ball.r <= opponentPaddleY + PADDLE_HEIGHT &&
            ball.x > opponentPaddleX &&
            ball.x < opponentPaddleX + PADDLE_WIDTH
        ) {
            ball.y = opponentPaddleY + PADDLE_HEIGHT + ball.r;
            ball.dy *= -1;
            ball.hits++;
            ball.speed = Math.min(MAX_SPEED, ball.speed + 0.5 * (ball.hits * 0.1));
            ball.r = Math.max(MIN_BALL_RADIUS, ball.r - 0.2);
        }

        // Scoring
        let winnerId = null;
        if (ball.y - ball.r < 0) { // Opponent misses
            scores[participants[0]]++; // My score increases
            winnerId = participants[0];
        } else if (ball.y + ball.r > GAME_HEIGHT) { // I miss
            scores[participants[1]]++; // Opponent's score increases
            winnerId = participants[1];
        }

        if (winnerId) {
            const winnerName = winnerId === userId ? "You" : "Stranger";
            const chatMessage = `${winnerName} scored! Score is now ${scores[participants[0]]} - ${scores[participants[1]]}`;
            await db.collection('chats').doc(roomId).collection('messages').add({
                text: chatMessage,
                sender: 'system',
                timestamp: admin.firestore.FieldValue.serverTimestamp(),
            });

            // Update the game state in one single transaction
            const updatedGameState = {
                ball: newBall(),
                paddles: game.paddles,
                scores: scores,
            };
            transaction.update(roomRef, { 'game': updatedGameState });

        } else {
            // Just update the ball position if no one scored
            transaction.update(roomRef, {
                'game.ball': ball,
                'game.scores': scores,
            });
        }

        return { success: true };
    });
});