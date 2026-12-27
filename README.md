# 🩺 HealthGPT

An AI health information assistant built as a ChatGPT-style web app with React, Express, MySQL and the Google Gemini API. It only answers questions about health and wellbeing.

> ⚠️ HealthGPT gives general information, not a diagnosis or prescription. For personal medical decisions, see a doctor. In an emergency, contact local emergency services.

## Screenshots

![Welcome screen](./screenshots/home.png)

![Chat](./screenshots/conversation.png)

<img src="./screenshots/mobile.png" alt="Mobile view" width="300">

## Features

- Email and password login, with private chats for each user
- Replies that stream in as they're written
- Stop, copy and regenerate replies
- Chat history with search, rename and delete
- Voice input with a moving sound wave
- Daily request limits per user and for the whole app
- Foldable sidebar and responsive layout for desktop and mobile

## Tech Stack

| Part | Tools |
|---|---|
| Frontend | React 19, Vite, CSS Modules, Axios, Lucide icons, React Markdown |
| Backend | Node.js, Express 5, JWT, bcryptjs, express-rate-limit |
| Database | MySQL (mysql2) |
| AI | Google Gemini API (`@google/genai`) |

## Architecture

![Architecture diagram](./Architecture.png)

## Getting Started

### Requirements

- Node.js 22.12 or newer
- MySQL (for example through MAMP or XAMPP)
- A [Gemini API key](https://aistudio.google.com/apikey)

### 1. Clone the repository

```bash
git clone https://github.com/selamkebu/chatGPT-clone-project.git
cd chatGPT-clone-project
```

### 2. Set up the database

Run `backend/db/schema.sql` in phpMyAdmin or the MySQL command line. Then create a database user:

```sql
CREATE USER 'chatgptclone_admin'@'localhost' IDENTIFIED BY 'your_password';
GRANT ALL PRIVILEGES ON chatgpt_clone.* TO 'chatgptclone_admin'@'localhost';
```

### 3. Start the backend

```bash
cd backend
npm install
cp .env.example .env
```

Fill in these values in `.env`:

| Variable | Description |
|---|---|
| `GEMINI_API_KEY` | Your Gemini API key |
| `DB_PASSWORD` | Password of the database user |
| `JWT_SECRET` | A long random string |
| `DAILY_USER_LIMIT` | Requests per user per day (default 20) |
| `DAILY_TOTAL_LIMIT` | Requests for all users per day (default 200) |

```bash
node index.js
```

The server runs on `http://localhost:4000`.

### 4. Start the frontend

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

## API Endpoints

All chat routes need a login token.

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/register` | Create an account |
| POST | `/api/auth/login` | Log in |
| GET | `/api/auth/me` | Get the current user |
| GET | `/api/chat/conversations?search=` | List or search chats |
| GET | `/api/chat/conversations/:id/messages` | Open a chat |
| POST | `/api/chat/messages` | Ask a question |
| POST | `/api/chat/conversations/:id/regenerate` | Redo the last reply |
| POST | `/api/chat/requests/:requestId/stop` | Stop a reply |
| PATCH | `/api/chat/conversations/:id` | Rename a chat |
| DELETE | `/api/chat/conversations/:id` | Delete a chat |

## Notes

- Voice input needs a browser with speech recognition, such as Chrome or Edge.
- On Gemini's free tier, Google may use your content to improve its products. Don't enter private health details.
- Never commit your `.env` file.

## Planned

- Image and PDF upload

## Author

**Selam Kebu**: [GitHub](https://github.com/selamkebu) 