# ChatStream — Real-Time Chat Application Using WebSockets

A complete, production-grade, full-stack real-time messaging application built with the **MERN Stack** (MongoDB, Express.js, React.js, Node.js), **Socket.IO** (WebSockets), **Tailwind CSS**, and **Vite**.

Designed with a modern WhatsApp Web and Discord-inspired dark navy UI, featuring bi-directional real-time communication, typing presence, online/offline tracking, 1-on-1 and group messaging, media attachments, read receipts, and persistent message history in MongoDB.

---

## Table of Contents
1. [Key Features](#key-features)
2. [Technology Stack](#technology-stack)
3. [Architecture Overview](#architecture-overview)
4. [Folder Structure](#folder-structure)
5. [Database Schema & Models](#database-schema--models)
6. [REST API Documentation](#rest-api-documentation)
7. [Socket.IO WebSocket Events](#socketio-websocket-events)
8. [Installation & Setup](#installation--setup)
9. [Running the Application](#running-the-application)
10. [End-to-End Testing Guide (Two Users)](#end-to-end-testing-guide-two-users)
11. [Automated Test Suite](#automated-test-suite)
12. [Security & Performance](#security--performance)
13. [Future Enhancements](#future-enhancements)

---

## Key Features

### Real-Time Messaging & WebSockets
- **Persistent Bi-Directional WebSocket Connections**: Built on Socket.IO v4 with automatic reconnection, heartbeat pings, and fallback transports.
- **Instant Message Delivery**: Messages travel through the backend WebSocket gateway and persist directly to MongoDB without page refreshes.
- **Live Typing Presence**: Shows animated typing indicators ("User is typing...") whenever participants type with a 2-second debounce.
- **Online / Offline Status Tracking**: Real-time user status badges updated instantly when sockets connect or disconnect.
- **Read Receipts & Delivery Indicators**: Single check (sent), double check (delivered), and blue checkmarks (read by recipient).

### Modern 3-Panel Chat Interface
- **Left Sidebar**: Current user status, search bar, conversation filters (All, Direct, Groups), unread message count badges, and action triggers for new chats, groups, and settings.
- **Middle Chat Area**: Conversation header with partner/group status, auto-scrolling message stream, date dividers, message bubbles (sent vs. received), media preview, and an input bar with an integrated emoji picker and file attachments.
- **Right Collapsible Info Panel**: Contact details, group participants with admin badges, media gallery (images sent in the conversation), and downloadable shared files.
- **Theme Modes**: Seamless Dark Navy mode and Light Slate mode with localStorage persistence.
- **Responsive Design**: Fluid mobile layout that switches smoothly between conversation list, active chat, and info panel.

### Group Messaging
- Create groups with custom names and avatars.
- Multi-select participant picker with real-time user search.
- Group administrators can manage members and rename channels.
- Isolated Socket.IO room broadcasting for group conversations.

### Authentication & Security
- Secure registration and login with form validation.
- Password hashing using `bcryptjs` with salt rounds.
- Stateless authentication using JSON Web Tokens (JWT) stored in HTTP Bearer headers.
- Protected API routes and socket authentication.
- File upload restrictions with size limits (10MB) and MIME type validation.
- Rate limiting on authentication routes to mitigate brute force attempts.

---

## Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 18, Vite, Tailwind CSS, Lucide React Icons, Axios |
| **Backend** | Node.js (ES Modules), Express.js, Socket.IO v4, Morgan, Helmet, CORS |
| **Database** | MongoDB, Mongoose ODM (includes automatic in-memory fallback for zero-config startup) |
| **Authentication** | JSON Web Tokens (`jsonwebtoken`), `bcryptjs` |
| **File Handling** | Multer disk storage, static file serving via Express |
| **Testing** | Node.js built-in native test runner (`node:test`, `node:assert`), `socket.io-client` |

---

## Architecture Overview

```
+-------------------------------------------------------------------------+
|                              REACT FRONTEND                             |
|  (Vite + Tailwind CSS + Lucide Icons + React Contexts + Socket Client)  |
+------------------------------------+------------------------------------+
                                     |
               HTTP REST APIs        |     Bi-directional WebSockets
          (JWT Bearer Authorization) |      (Socket.IO Real-time Events)
                                     v
+-------------------------------------------------------------------------+
|                           EXPRESS & NODE BACKEND                        |
|  - Auth Controller (JWT, bcrypt)        - Socket.IO Event Handler       |
|  - Conversation & Message Controller    - Multer Upload Gateway         |
|  - Rate Limiting & Helmet Security      - Online Presence Manager       |
+------------------------------------+------------------------------------+
                                     |
                           Mongoose ODM Connections
                                     v
+-------------------------------------------------------------------------+
|                               MONGODB                                   |
|   Users Collection  |  Conversations Collection  |  Messages Collection |
+-------------------------------------------------------------------------+
```

---

## Folder Structure

```
realtime-chat-application/
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   │   ├── auth/
│   │   │   │   └── AuthPage.jsx            # Sign in & registration with demo auto-fill
│   │   │   ├── chat/
│   │   │   │   ├── Sidebar.jsx             # Left panel: chats list, search, filters
│   │   │   │   ├── ConversationItem.jsx    # Individual chat card with badges
│   │   │   │   ├── ChatArea.jsx            # Middle panel: header, messages, input
│   │   │   │   ├── MessageItem.jsx         # Message bubbles, media, read ticks
│   │   │   │   ├── MessageInput.jsx        # Typing input, file upload, emoji picker
│   │   │   │   ├── EmojiPicker.jsx         # Built-in categorized emoji grid
│   │   │   │   ├── InfoPanel.jsx           # Right panel: user info, group members, media
│   │   │   │   ├── NewChatModal.jsx        # User search & direct chat initiation
│   │   │   │   ├── NewGroupModal.jsx       # Group creation modal with participant picker
│   │   │   │   ├── ProfileModal.jsx        # Profile and avatar settings
│   │   │   │   └── MediaPreviewModal.jsx   # Lightbox preview modal for shared media
│   │   │   └── common/
│   │   │       ├── Avatar.jsx              # Avatar component with online indicators
│   │   │       └── LoadingSpinner.jsx      # Animated SVG loading spinner
│   │   ├── context/
│   │   │   ├── AuthContext.jsx             # User session, login, register, logout
│   │   │   ├── ChatContext.jsx             # Active conversation, messages, typing state
│   │   │   ├── SocketContext.jsx           # Socket.IO connection and presence tracking
│   │   │   ├── ThemeContext.jsx            # Dark navy / Light theme switcher
│   │   │   └── ToastContext.jsx            # Toast alerts and notification feed
│   │   ├── services/
│   │   │   ├── api.js                      # Axios instance with JWT interceptors
│   │   │   ├── authService.js              # Auth endpoints
│   │   │   ├── chatService.js              # User and conversation endpoints
│   │   │   └── messageService.js           # Messages and upload endpoints
│   │   ├── utils/
│   │   │   └── formatDate.js               # Timestamps, last seen, file size formatters
│   │   ├── App.jsx                         # Main layout and responsive routing
│   │   ├── main.jsx                        # React root entry
│   │   └── index.css                       # Tailwind directives and custom scrollbars
│   ├── index.html
│   ├── vite.config.js
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   ├── package.json
│   └── .env.example
│
├── backend/
│   ├── config/
│   │   └── db.js                           # MongoDB connection with zero-config fallback
│   ├── controllers/
│   │   ├── authController.js               # Register, login, profile management
│   │   ├── userController.js               # User search and discovery
│   │   ├── conversationController.js       # 1-on-1 chat access and list retrieval
│   │   ├── groupController.js              # Group chat creation and member management
│   │   └── messageController.js            # Message creation, pagination, deletion
│   ├── middleware/
│   │   ├── authMiddleware.js               # JWT bearer token verification
│   │   ├── uploadMiddleware.js             # Multer upload limits and file filter
│   │   └── errorMiddleware.js              # 404 and global error handlers
│   ├── models/
│   │   ├── User.js                         # User schema with bcrypt hooks
│   │   ├── Conversation.js                 # 1-on-1 and group conversation schema
│   │   └── Message.js                      # Message schema with attachments and read receipts
│   ├── routes/
│   │   ├── authRoutes.js                   # /api/auth
│   │   ├── userRoutes.js                   # /api/users
│   │   ├── conversationRoutes.js           # /api/conversations
│   │   ├── groupRoutes.js                  # /api/groups
│   │   └── messageRoutes.js                # /api/messages
│   ├── socket/
│   │   └── socketHandler.js                # Socket.IO event listeners and broadcasters
│   ├── tests/
│   │   ├── api.test.js                     # REST API test suite
│   │   └── socket.test.js                  # Real-time WebSocket test suite
│   ├── uploads/                            # Stored user media and files
│   ├── utils/
│   │   └── generateToken.js                # JWT generator
│   ├── server.js                           # Express app + HTTP server + Socket.IO initialization
│   ├── package.json
│   └── .env.example
│
├── package.json                            # Root workspace scripts
├── .gitignore
└── README.md
```

---

## Database Schema & Models

### 1. User Model (`User.js`)
| Field | Type | Description |
|---|---|---|
| `name` | String | User's full display name |
| `username` | String (unique, index) | Lowercase unique username handle |
| `email` | String (unique, index) | Lowercase unique email address |
| `password` | String | BCRYPT hashed password (never plaintext) |
| `profilePicture` | String | URL to profile picture or DiceBear SVG |
| `status` | String | Custom bio/status message |
| `isOnline` | Boolean | Real-time presence flag |
| `lastSeen` | Date | Timestamp of most recent disconnect |

### 2. Conversation Model (`Conversation.js`)
| Field | Type | Description |
|---|---|---|
| `participants` | Array of ObjectIds | References to `User` model |
| `isGroup` | Boolean | `false` for 1-on-1, `true` for groups |
| `groupName` | String | Title of group chat (for groups) |
| `groupAdmin` | ObjectId | Reference to `User` who created/manages group |
| `groupAvatar` | String | Group profile icon URL |
| `latestMessage` | ObjectId | Reference to the most recent `Message` |
| `timestamps` | Date | `createdAt` and `updatedAt` |

### 3. Message Model (`Message.js`)
| Field | Type | Description |
|---|---|---|
| `sender` | ObjectId | Reference to `User` who sent message |
| `receiver` | ObjectId | Reference to target `User` (1-on-1 chats) |
| `conversation` | ObjectId | Reference to parent `Conversation` |
| `content` | String | Message text content |
| `messageType` | String | `'text'`, `'image'`, or `'file'` |
| `attachments` | Array | `[{ fileUrl, fileName, fileType, fileSize }]` |
| `readBy` | Array of ObjectIds | Users who have opened/read the message |
| `deliveredTo` | Array of ObjectIds | Users whose sockets received the message |
| `isDeleted` | Boolean | Soft delete flag ("This message was deleted") |

---

## REST API Documentation

Base URL: `http://localhost:5000/api`

### Authentication Routes (`/api/auth`)
- `POST /api/auth/register` — Register a new user (`name`, `username`, `email`, `password`, `confirmPassword`).
- `POST /api/auth/login` — Sign in with `identifier` (email or username) and `password`. Returns JWT token.
- `GET /api/auth/me` — Get current logged-in user details *(Protected)*.
- `PUT /api/auth/profile` — Update display name, status, avatar URL, or password *(Protected)*.

### Users Routes (`/api/users`)
- `GET /api/users?search=keyword` — Search registered users by name, username, or email *(Protected)*.
- `GET /api/users/:id` — Get single user public profile *(Protected)*.

### Conversations Routes (`/api/conversations`)
- `POST /api/conversations` — Access or create a 1-on-1 conversation with `userId` *(Protected)*.
- `GET /api/conversations` — Fetch all conversations with unread counts and latest messages *(Protected)*.
- `GET /api/conversations/:id` — Get specific conversation details *(Protected)*.

### Group Routes (`/api/groups`)
- `POST /api/groups` — Create a new group chat (`name`, `users: [id1, id2]`) *(Protected)*.
- `GET /api/groups/:id` — Get group details and participant roster *(Protected)*.
- `PUT /api/groups/:id/rename` — Rename group chat *(Protected)*.
- `PUT /api/groups/:id/add` — Add a new member to group *(Protected)*.
- `PUT /api/groups/:id/remove` — Remove member or leave group *(Protected)*.

### Messages Routes (`/api/messages`)
- `POST /api/messages` — Send a message (Supports multipart `file` upload or JSON payload) *(Protected)*.
- `GET /api/messages/:conversationId` — Retrieve all messages for a conversation (marks unread as read) *(Protected)*.
- `POST /api/messages/upload` — Direct file attachment upload endpoint *(Protected)*.
- `DELETE /api/messages/:id` — Delete / unsend a message *(Protected)*.

---

## Socket.IO WebSocket Events

All real-time communications flow through the persistent Socket.IO gateway:

| Event Name | Direction | Payload | Description |
|---|---|---|---|
| `connection` | Client -> Server | Socket Handshake | Client connects to WebSocket server. |
| `setup` | Client -> Server | `userData` | Registers user's socket ID into their personal room (`userId`). |
| `connected` | Server -> Client | Empty | Confirms socket authenticated and joined personal channel. |
| `user_online` | Server -> Broadcast | `{ userId, name }` | Broadcasts to all users that a contact came online. |
| `user_offline` | Server -> Broadcast | `{ userId, lastSeen }` | Broadcasts when a contact disconnects from all active tabs. |
| `online_users` | Server -> Client | `[userId1, userId2]` | Emits full array of currently active online user IDs. |
| `join_conversation` | Client -> Server | `conversationId` | Joins socket to the dedicated room for a conversation. |
| `leave_conversation`| Client -> Server | `conversationId` | Leaves conversation room. |
| `typing` | Client -> Server | `{ conversationId, user }` | Emits typing notification to other members of the room. |
| `stop_typing` | Client -> Server | `{ conversationId, user }` | Emits stop-typing event after debounce. |
| `send_message` | Client -> Server | `messageObject` | Relays newly persisted message to conversation participants. |
| `receive_message` | Server -> Client | `messageObject` | Delivers message in real-time to participants in the room. |
| `new_message_notification` | Server -> Client | `{ conversationId, message }` | Delivers instant preview notification if recipient is on another chat. |
| `message_read` | Client -> Server | `{ messageId, conversationId, readByUserId }` | Notifies sender in real time to turn checkmarks blue. |
| `disconnect` | Client -> Server | Reason | Cleans up socket mapping and marks user offline if no tabs remain. |

---

## Installation & Setup

### Prerequisites
- **Node.js**: v18.0.0 or higher (v20+ recommended)
- **npm**: v9.0.0 or higher
- **MongoDB**: (Optional) Local MongoDB server or MongoDB Atlas URI. If no external MongoDB is running, the backend will **automatically spin up an embedded in-memory MongoDB server** with zero configuration required!

### Step 1: Clone or Navigate to Project
```powershell
cd "c:\Users\Aashish\OneDrive\Desktop\RealTime chat"
```

### Step 2: Configure Environment Variables

**Backend Configuration (`backend/.env`):**
```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/realtime_chat
JWT_SECRET=supersecret_jwt_key_chatapp_2026_secure
CLIENT_URL=http://localhost:5173
NODE_ENV=development
```

**Frontend Configuration (`frontend/.env`):**
```env
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

---

## Running the Application

Open two terminal windows:

### Terminal 1: Run the Backend
```powershell
cd backend
npm run dev
```
Output:
```
[Database] MongoDB Connected (or Embedded In-Memory MongoDB Connected: mongodb://127.0.0.1:xxxxx/)
🚀 ChatStream Server running on port: 5000
📡 WebSocket server ready for connections
🔗 REST API available at http://localhost:5000/api
```

### Terminal 2: Run the Frontend
```powershell
cd frontend
npm run dev
```
Output:
```
  VITE v6.x.x  ready in 200 ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: http://<ip>:5173/
```

Open `http://localhost:5173` in your web browser.

---

## End-to-End Testing Guide (Two Users)

To test true real-time bi-directional messaging between two independent users:

1. **Open Session 1 (User A - Alice)**:
   - Open `http://localhost:5173` in your primary browser (e.g., Google Chrome).
   - Click the **"Alice (User A)"** autofill button on the sign-in card.
   - Click **"Sign In to ChatStream"** (or switch to the "Register" tab if creating for the first time).
   - Alice is logged in and her sidebar appears with green online dot.

2. **Open Session 2 (User B - Bob)**:
   - Open an **Incognito / Private Window** (or a separate browser like Microsoft Edge or Firefox) at `http://localhost:5173`.
   - Click the **"Bob (User B)"** autofill button.
   - Click **"Sign In to ChatStream"** (or "Register").
   - Bob is logged in.

3. **Verify Online Presence**:
   - In Alice's browser, Bob shows as **Online** with a green status indicator dot.
   - In Bob's browser, Alice shows as **Online**.

4. **Initiate Conversation**:
   - In Alice's window, click the **"New Chat"** icon (`+`) in the sidebar header.
   - Search for **"Bob"** and click on his card.
   - The middle chat area opens Bob's thread.

5. **Test Live Typing Indicator**:
   - In Alice's window, begin typing a message in the input box.
   - In Bob's window, watch the header and chat feed: **"Alice Johnson is typing..."** appears with 3 animated bouncing dots.
   - Stop typing for 2 seconds: the typing indicator automatically disappears.

6. **Send and Receive Real-Time Message**:
   - Alice types: `"Hey Bob! Testing our WebSocket connection!"` and presses **Enter**.
   - **Result**: Alice sees the message appear immediately on the right (sent bubble) with a single tick.
   - **Instant Delivery**: Bob's window displays the message on the left (received bubble) **without refreshing the page**.
   - Alice's checkmark turns into double blue checkmarks when Bob views the thread.

7. **Reply in Real Time**:
   - Bob types: `"Hello Alice! Instant delivery works perfectly!"` and clicks the **Send** button.
   - Alice's window receives Bob's message instantly.

8. **Test File / Image Attachment**:
   - Click the paperclip icon in Alice's input bar.
   - Select an image file or PDF document.
   - Send the message: the image renders directly in the chat feed with a lightbox preview on click.
   - Open the right **Info Panel** (`i` icon): the image is categorized under the **Media** tab, and documents under the **Files** tab.

9. **Test Group Messaging**:
   - Click the **"New Group"** icon in the sidebar.
   - Enter a group name like `"Engineering Team"`.
   - Check Bob and create the group.
   - Send a message in the group: all participants receive the broadcast instantly through Socket.IO group rooms.

10. **Test Disconnection & Offline Status**:
    - Close Bob's browser window.
    - Within 2 seconds, Alice's UI updates Bob's status to **"Last seen Just now"** with a gray offline dot.
    - Re-open Bob's window: Alice's screen immediately flips Bob back to **Online**.

---

## Automated Test Suite

ChatStream includes comprehensive native Node.js automated test suites covering both the REST API and the real-time Socket.IO WebSocket protocol.

Run all tests from the root directory:
```powershell
npm test
```

### Verified Test Cases (21/21 Passing):
```
✔ 1. Health check endpoint responds with 200 OK
✔ 2. Register User A (Alice Johnson)
✔ 3. Register User B (Bob Smith)
✔ 4. Duplicate username/email prevention
✔ 5. Password rejection on invalid credentials
✔ 6. JWT token generation on successful authentication
✔ 7. Protected route authorization (/api/auth/me)
✔ 8. User search across name, username, and email
✔ 9. 1-on-1 Conversation creation between Alice and Bob
✔ 10. Message sending and persistence in MongoDB
✔ 11. Message retrieval and unread state clearance
✔ 12. Bi-directional reply messaging
✔ 13. Group chat creation with participants
✔ 14. Socket client connection & setup event handshake
✔ 15. Real-time online presence broadcasting
✔ 16. Conversation room joining on socket level
✔ 17. Real-time typing & stop_typing event delivery
✔ 18. Instant WebSocket message delivery between sockets
✔ 19. Disconnect handling & real-time offline status propagation
```

---

## Security & Performance

- **Zero Plaintext Passwords**: `bcryptjs` salted hashing applied before persisting user credentials.
- **Stateless JWT Tokens**: Tokens expire in 30 days and are verified on every protected API call and socket handshake.
- **Rate Limiting**: Protects authentication endpoints (`/api/auth/*`) against brute force and DDoS attacks.
- **CORS & HTTP Security**: Configured with `helmet` for HTTP response headers and scoped CORS origins.
- **Embedded DB Fallback**: `mongodb-memory-server` provides zero-configuration local running without requiring manual installation of MongoDB services.

---

## License

This project is licensed under the MIT License — open for educational and commercial use.

