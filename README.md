# Portfolio (MERN) with admin page

Public site at `/`. Your private editor at `/admin` (password login). Content and images are stored in MongoDB, so edits go live instantly with no GitHub steps.

## Put it online (free, about 15 minutes)

### 1. Database (MongoDB Atlas)
1. Create a free account at mongodb.com/atlas and create a free **M0** cluster.
2. **Database Access** > add a database user (username + password, save them).
3. **Network Access** > Add IP Address > **Allow access from anywhere** (0.0.0.0/0).
4. **Database > Connect > Drivers** > copy the connection string. Replace `<password>` with your password and put `/portfolio` before the `?`, like:
   `mongodb+srv://user:PASSWORD@cluster0.xxxx.mongodb.net/portfolio?retryWrites=true&w=majority`

### 2. Code on GitHub
Create a new repo (private is fine) and upload everything in this folder. Do not upload `node_modules` or `.env`.

### 3. Host it (Render)
1. Sign up at render.com with GitHub. **New > Blueprint** and pick your repo (it reads `render.yaml`).
2. When asked, enter `MONGODB_URI` (from step 1) and `ADMIN_PASSWORD` (choose a long, strong password).
3. Deploy. In a few minutes you get an address like `https://portfolio-xxxx.onrender.com`.

### 4. Use it
- Visit `/admin` on your site, log in, edit, press **Save**. Photos and certificates upload from the form.
- Nothing on the public page links to `/admin`.

Notes: free Render services go to sleep when idle, so the first visit after a quiet period can take about a minute. A custom domain can be added later in Render settings.

## Run on your computer
```
cd server && cp .env.example .env     # fill in the values
npm install && npm start
# second terminal
cd client && npm install && npm run dev   # opens http://localhost:5173 (admin at /admin)
```
