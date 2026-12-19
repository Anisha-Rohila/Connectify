<div align="center">

# Connectify

**Connect Beyond Conversations.**

A full-stack real-time chat application built with React, Express, Socket.IO and MongoDB.

</div>

---

## Features

**Core**
- Sign up / log in with JWT authentication and bcrypt-hashed passwords
- One-to-one real-time messaging with Socket.IO
- Image messages (uploaded to Cloudinary)
- Online users, unseen-message counters, profile editing

**Advanced features**
- Typing indicator (Socket.IO)
- Message reactions (❤️ 😂 👍 😮 😢) saved in MongoDB, updated live
- Reply to a message with a quoted preview
- Search inside the current conversation (highlighted matches, next / previous)
- Message status: **Sent → Delivered → Seen** (Delivered is only set when the receiver has a live connection or connects later)
- Presence: real-time online / offline plus *last seen*
- Profile customisation: picture, name, bio and a short status message (visible to others live)
- Built-in emoji picker, toast notifications for messages in other chats, unread counters (also in the browser tab title)
- Redesigned dark purple UI: glassmorphism panels, loading skeletons, empty states, responsive on mobile / tablet / desktop
- Sign-up with confirm password, optional profile picture, terms checkbox, live password checklist; login with "Remember me" and show / hide password
- Safer backend: input validation, proper HTTP status codes, JWT expiry, JWT-authenticated sockets, image validation, login rate limiting

## Tech stack

| Layer | Technology |
|-------|------------|
| Frontend | React 19, Vite 7, Tailwind CSS 4, React Router 7, Axios, react-hot-toast, socket.io-client |
| Backend | Node.js, Express 5, Socket.IO 4, Mongoose 8, JSON Web Tokens, bcryptjs |
| Database | MongoDB (Atlas or local) |
| Media | Cloudinary (image upload) |

## Folder structure

```
Connectify/
├── client/                     # React + Vite frontend
│   ├── context/                # AuthContext.jsx, ChatContext.jsx (global state + socket events)
│   ├── public/favicon.svg
│   ├── src/
│   │   ├── assets/             # logo + favicon
│   │   ├── components/         # Sidebar, ChatContainer, RightSidebar, MessageBubble, EmojiPicker,
│   │   │                       # Avatar, Logo, Icons, AuthShell, Feedback, ImageLightbox, LegalModal
│   │   ├── lib/utils.js
│   │   ├── pages/              # HomePage, LoginPage, SignupPage, ProfilePage
│   │   ├── App.jsx, main.jsx, index.css
│   ├── .env.example
│   └── package.json
├── server/                     # Express + Socket.IO backend
│   ├── controllers/            # userController.js, messageController.js
│   ├── lib/                    # db, socket, cloudinary, validators, rateLimit, response, utils
│   ├── middleware/auth.js
│   ├── models/                 # User.js, Message.js
│   ├── routes/                 # userRoutes.js, messageRoutes.js
│   ├── seed/                   # seed.js, demoData.js  (demo data; NOT run on server start)
│   ├── tests/                  # node:test suites
│   ├── server.js
│   ├── .env.example
│   └── package.json
├── docs/screenshots/
├── package.json                # convenience scripts for the whole repo
└── README.md
```

## Getting started

### 1. Prerequisites
- Node.js 18 or newer (developed with Node 22)
- A MongoDB database (see below)
- Optional: a Cloudinary account for image uploads

### 2. Install

```bash
npm run install:all        # or run `npm install` inside server/ and client/ separately
```

### 3. MongoDB setup
**MongoDB Atlas (free tier)**
1. Create a free cluster at <https://www.mongodb.com/atlas>.
2. *Database Access* → add a database user (username + password).
3. *Network Access* → add your IP address (or `0.0.0.0/0` for testing only).
4. *Connect → Drivers* → copy the connection string and use it as `MONGODB_URI`, **without** a database name:
   `mongodb+srv://<db_user>:<db_password>@cluster0.xxxxx.mongodb.net`
   (If your password has special characters, URL-encode them.)

**Local MongoDB:** install MongoDB Community Server and use `MONGODB_URI=mongodb://127.0.0.1:27017`.

The database name defaults to `connectify` (`MONGODB_DB_NAME`).

> If the server prints `querySrv ECONNREFUSED` with Atlas (seen on some Windows networks), add `DNS_SERVERS=8.8.8.8,8.8.4.4` to `server/.env`.

### 4. Cloudinary setup (optional)
Needed only for profile pictures and image messages. Everything else works without it; image actions show a clear "upload is not configured" message.
1. Create a free account at <https://cloudinary.com>.
2. From the dashboard copy **Cloud name**, **API Key** and **API Secret** into `server/.env`.

### 5. Environment variables

Copy the examples and fill them in. **Never commit real `.env` files.**

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

| File | Variable | Purpose |
|------|----------|---------|
| server | `MONGODB_URI` | MongoDB connection string (no database name) |
| server | `MONGODB_DB_NAME` | Database name (default `connectify`) |
| server | `JWT_SECRET` | **Required.** Long random string used to sign tokens |
| server | `JWT_EXPIRES_IN` / `JWT_REMEMBER_EXPIRES_IN` | Token lifetime (default `7d` / `30d`) |
| server | `PORT` | Server port (default `5000`) |
| server | `CLIENT_URL` | Allowed browser origin(s), comma separated |
| server | `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Image uploads |
| server | `DNS_SERVERS` | Optional DNS override for Atlas SRV lookups |
| server | `DEMO_PASSWORD` | Optional password for seeded demo accounts |
| client | `VITE_BACKEND_URL` | URL of the server, e.g. `http://localhost:5000` |

Generate a strong secret: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`

### 6. Run

Open **two terminals**:

```bash
# Terminal 1 - backend
cd server
npm run dev          # nodemon; or `npm start`

# Terminal 2 - frontend
cd client
npm run dev          # http://localhost:5173
```

Health check: <http://localhost:5000/api/status> should say **Server is Live**.

Production build of the frontend: `cd client && npm run build` (output in `client/dist`).

## Demo data (seed script)

The seed script is **separate** from the server and is never run automatically.

```bash
cd server
npm run seed                   # create demo users + sample conversations
npm run seed:clear -- --yes    # remove ONLY demo users and the messages between them
```

- Safe to run repeatedly: existing users are matched by email and **never modified**; a conversation is only created if that pair has no messages yet.
- Eight fictional users, four sample conversations with timestamps, reactions, a reply, and read / unread / delivered states.
- Passwords are stored as bcrypt hashes. E-mails use the reserved `example.com` domain, avatars are generated initials, and no real person's data is used.
- Demo users are labelled **Demo** in the UI and are never shown as online unless someone is genuinely logged in with that account.

### Demo accounts (for testing only)

All demo accounts share the password **`Demo@1234`** (or the value of `DEMO_PASSWORD`).

| Name | Email |
|------|-------|
| Aanya Sharma | aanya.sharma@example.com |
| Rahul Verma | rahul.verma@example.com |
| Priya Mehta | priya.mehta@example.com |
| Arjun Kapoor | arjun.kapoor@example.com |
| Sneha Gupta | sneha.gupta@example.com |
| Rohan Malhotra | rohan.malhotra@example.com |
| Neha Singh | neha.singh@example.com |
| Kabir Khanna | kabir.khanna@example.com |

The sample conversations are between demo users, so log in as e.g. Aanya (chats with Rahul and Priya), Rahul (Aanya, Arjun) or Neha (Sneha) to see them. To see live features, open two browsers (or one normal and one private window) logged in as two different accounts.

> These credentials are public and meant for local demos. Do not seed demo accounts into a production database.

## API overview

All responses look like `{ "success": true|false, "message"?: "...", ...data }`. Protected routes expect the JWT in the `token` header (an `Authorization: Bearer` header also works).

| Method | Route | Description |
|--------|-------|-------------|
| POST | `/api/auth/signup` | Create account (`fullName`, `email`, `password`, `confirmPassword`, optional `profilePic`, `bio`) |
| POST | `/api/auth/login` | Log in (`email`, `password`, optional `rememberMe`) |
| GET | `/api/auth/check` | Current user from token |
| PUT | `/api/auth/update-profile` | Update `fullName`, `bio`, `statusMessage`, `profilePic` |
| GET | `/api/messages/users` | Contacts with last message and unseen counts |
| GET | `/api/messages/:id` | Conversation with a user (marks theirs as seen) |
| POST | `/api/messages/send/:id` | Send `text` / `image` / `replyTo` |
| PUT | `/api/messages/mark/:id` | Mark one message as seen |
| PUT | `/api/messages/react/:id` | Toggle / change a reaction (`emoji`) |

Socket.IO: the client connects with `auth: { token }`. Events: `getOnlineUsers`, `newMessage`, `typing`, `stopTyping`, `messagesSeen`, `messagesDelivered`, `messageReaction`, `userUpdated`, `userLastSeen`.

## Tests

```bash
cd server && npm test
```
22 tests cover validators, controllers (login, signup, reactions, send), the real Socket.IO server (authentication, presence, typing relay, last seen, delivered) and the seed script. Database calls are stubbed in these tests, so they do not need MongoDB.

## Screenshots

UI previews rendered from the actual client with demo-style data. Replace them with your own captures when you like.

| | |
|---|---|
| ![Login](docs/screenshots/01-login.png) | ![Signup](docs/screenshots/02-signup.png) |
| ![Dashboard](docs/screenshots/03-dashboard.png) | ![Typing indicator](docs/screenshots/04-typing-indicator.png) |
| ![Emoji picker](docs/screenshots/05-emoji-picker.png) | ![Notification and unread](docs/screenshots/06-notification-unread.png) |
| ![Tablet](docs/screenshots/07-tablet.png) | ![Mobile list](docs/screenshots/08-mobile-list.png) |

## Notes and limitations
- Image upload requires valid Cloudinary keys.
- Presence uses an in-memory map, so run a single server instance (or add a Socket.IO adapter such as Redis to scale out).
- Chat history is loaded in one request per conversation (no pagination yet).
- Terms of Use / Privacy Policy text in the signup form is sample text for a demo project.

## License
Educational project. Add the license of your choice.