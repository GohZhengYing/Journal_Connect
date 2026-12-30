# Client

The Front End of this website is built with React and TypeScript, bundled with Vite.

## Pages
I've split the website into pages, and each page has its own component and CSS file. Shared pieces such as the navigation bar, post cards and dialogs live in `src/components`.
### Login
This is the page where users either log in to their account or create a new account if they are a new user
### My journal (Home)
This is the main page of the website where users will post, edit or delete their journals
### Feed
This is the page where users view the posts of their friends, or discover public journals from other people
### Profile
This is the page where users read one person's journal and send them a friend request
### Friends
This is the page where users manage their friends, answer friend requests and search for people
### Settings
Users can update their account information and privacy on this page

## Scripts

- `npm run dev` runs the app at http://localhost:5173
- `npm run build` typechecks and builds the app into `build/`
- `npm run preview` serves the production build locally

Set `VITE_API_URL` to the server's address (see `.env.example`).
