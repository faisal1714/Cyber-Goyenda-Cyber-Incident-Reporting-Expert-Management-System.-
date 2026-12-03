# Architecture (Cyber Goyenda )

Event-driven features on top of a layered design (Lab Report 07).

| Layer | Folder | Tech |
|---|---|---|
| User Portal + Admin/Expert dashboards | `frontend/` | React, Tailwind, Axios, socket.io-client |
| REST API | `backend/routes`, `backend/middleware` | Node.js, Express, JWT, bcrypt, Google OAuth |
| Real-time chat | `backend/chat` | Socket.IO (one room per incident, JWT handshake) |
| Notification service | `backend/services/notificationService.js` | Nodemailer + HTTP SMS gateway |
| Template engine | `backend/utils/templateMatcher.js` | keyword scoring with confidence |
| Database | `backend/db` | MySQL |

## Main flows
- **Submit incident**: `POST /api/incidents` -> JWT check -> template engine (confidence) -> save -> notify.
- **Assignment**: admin `POST /api/admin/incidents/:id/assign` -> sets `expert_id` -> notify user -> chat opens.
- **Chat**: client connects with `{ auth: { token } }`, emits `chat:join`, then `chat:message`; server checks ownership/assignment, stores in `chat_messages`, broadcasts to room `incident:<id>`.
- **Status change** (expert or admin): `user_incidents.admin_status` updated -> `notifyStatusChange()` -> email/SMS logged in `notifications`.

## Roles
`user`, `expert`, `admin` - separate JWT `type` claim and separate middleware.
