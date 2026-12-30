# Journal Connect

Journal Connect is a platform for users to write their journals and post it online anytime anywhere.
This was my attempt at creating a "social media" like website.

## Sharing

You can let your peers read your journals and share your experiences with others by adding them as friends. Your feed shows your friends' latest entries, and **Discover** shows public journals from people you may want to know.

## Fully customizable posts

Upload a photo to make your post look more interesting, you can edit your post whenever you want.

## Privacy

Each journal is either public or friends-only. Friends can always read each other's journals.

The username `username` is a shared **demo account**. It can browse but not change anything, and the server enforces this.

## Project consists of 2 parts

The project is split into client (front end) and server (back end).

| Folder    | What it is                                     |
| --------- | ---------------------------------------------- |
| `client/` | React 18 + TypeScript app, built with Vite     |
| `server/` | Express + TypeScript API on MongoDB (Mongoose) |
| `brand/`  | The logo mark (SVG and 512px PNG)              |

## Running locally

You need Node 18 or newer and a MongoDB connection string.

```bash
# API: http://localhost:5000
cd server
cp .env.example .env      # then fill in MONGO_URI and JWT_SECRET
npm install
npm run dev

# Web app: http://localhost:5173
cd client
cp .env.example .env      # VITE_API_URL defaults to http://localhost:5000
npm install
npm run dev
```

`npm run build` in each folder typechecks and builds for production. The client is built into `client/build` and the server into `server/dist`, which `npm start` runs.

## Deploying

### API on Render

Create a **Web Service** from this repository with these settings, or use **New > Blueprint**, which reads `render.yaml`:

| Setting        | Value                                   |
| -------------- | --------------------------------------- |
| Root Directory | `server`                                |
| Build Command  | `npm ci --include=dev && npm run build` |
| Start Command  | `npm start`                             |
| Health Check   | `/`                                     |

Environment variables:

| Variable        | Value                                                          |
| --------------- | -------------------------------------------------------------- |
| `MONGO_URI`     | Your MongoDB Atlas connection string                           |
| `JWT_SECRET`    | A long random string                                           |
| `CLIENT_ORIGIN` | The web app's Netlify URL, e.g. `https://journal-connect.netlify.app` |
| `NODE_VERSION`  | `22`                                                           |

Render sets `PORT` itself. In MongoDB Atlas, under **Network Access**, allow `0.0.0.0/0`, because free Render services have no fixed outbound IPs.

### Web app on Netlify

Set the site's **Base directory** to `client`. Netlify then reads `client/netlify.toml` for the build command (`npm run build`), the publish folder (`build`), and the rule that makes links like `/friends` work on reload.

Add the environment variable `VITE_API_URL` with the API's Render URL, e.g. `https://journal-connect-api.onrender.com`. Vite builds this value into the app, so trigger a new deploy after changing it.

## API

Every route except signup and login needs an `Authorization: Bearer <token>` header. Errors come back as `{ message, field? }` with a matching HTTP status.

| Method & path                               | Purpose                                  |
| ------------------------------------------- | ---------------------------------------- |
| `POST /auth/signup`, `POST /auth/login`     | Returns `{ token, user }`                |
| `GET /auth/me`                              | The signed-in user                       |
| `GET /posts/mine`, `/posts/feed`, `/posts/explore` | Own entries, friends' entries, public entries |
| `POST /posts`, `PATCH /posts/:id`, `DELETE /posts/:id` | Write, edit, delete (owner only) |
| `GET /users/search?q=`, `GET /users/:id`    | Find people; view a journal              |
| `GET /friends`, `GET /friends/requests`     | Friends; sent and received requests      |
| `POST /friends/requests/:userId`            | Send a request (accepts theirs if they already asked) |
| `DELETE /friends/requests/:userId`          | Withdraw a request                       |
| `POST /friends/requests/:userId/accept` / `decline` | Answer a request                 |
| `DELETE /friends/:userId`                   | Unfriend                                 |
| `PATCH /account/profile`, `/email`, `/password`, `/privacy`; `DELETE /account` | Settings. Email, password and deletion need the current password. |
