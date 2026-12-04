const { Server } = require('socket.io');
const pool = require('../db/pool');
const { verifyToken } = require('../utils/jwt');
const { canAccess, getIncidentRow } = require('../services/incidentAccess');
const { cleanMessage, actorName } = require('./validate');

/**
 * Real-time chat between a victim and the expert assigned to the case.
 * One Socket.IO room per incident: "incident:<id>".
 * Messages are persisted in chat_messages so history survives reloads.
 */
function initSocket(httpServer, allowedOrigins) {
  const io = new Server(httpServer, { cors: { origin: allowedOrigins } });

  // JWT handshake: the client sends { auth: { token } }
  io.use((socket, next) => {
    try {
      const decoded = verifyToken(socket.handshake.auth?.token || '');
      if (!['user', 'expert', 'admin'].includes(decoded.type)) throw new Error('bad type');
      socket.actor = decoded;
      next();
    } catch (err) {
      next(new Error('Unauthorized'));
    }
  });

  io.on('connection', (socket) => {
    socket.on('chat:join', async (incidentId, ack) => {
      try {
        const incident = await getIncidentRow(incidentId);
        if (!canAccess(socket.actor, incident)) {
          return ack?.({ ok: false, error: 'Not allowed' });
        }
        if (!incident.expert_id) {
          return ack?.({ ok: false, error: 'Chat opens once an expert is assigned' });
        }
        socket.join(`incident:${incident.id}`);
        ack?.({ ok: true });
      } catch (err) {
        console.error(err);
        ack?.({ ok: false, error: 'Server error' });
      }
    });

    socket.on('chat:message', async ({ incidentId, message } = {}, ack) => {
      try {
        const text = cleanMessage(message);
        if (!text) return ack?.({ ok: false, error: 'Invalid message' });

        // must have joined the room first (which already checked access)
        if (!socket.rooms.has(`incident:${incidentId}`)) {
          return ack?.({ ok: false, error: 'Join the chat first' });
        }

        const senderName = actorName(socket.actor);
        const [result] = await pool.query(
          `INSERT INTO chat_messages (incident_id, sender_type, sender_id, sender_name, message)
           VALUES (?, ?, ?, ?, ?)`,
          [incidentId, socket.actor.type, socket.actor.id, senderName, text]
        );

        const payload = {
          id: result.insertId,
          incident_id: Number(incidentId),
          sender_type: socket.actor.type,
          sender_id: socket.actor.id,
          sender_name: senderName,
          message: text,
          sent_at: new Date().toISOString(),
        };
        io.to(`incident:${incidentId}`).emit('chat:message', payload);
        ack?.({ ok: true });
      } catch (err) {
        console.error(err);
        ack?.({ ok: false, error: 'Server error' });
      }
    });
  });

  return io;
}

module.exports = { initSocket };
