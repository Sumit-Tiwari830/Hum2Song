# Hum2Tune Studio — Complete Production Deployment Guide

Because FastAPI (`backend/main.py`) serves **both** the REST API (`/api/*`) and the built React UI (`frontend/dist/`), you can deploy the entire application as a **single unified service** using the included [`Dockerfile`](./Dockerfile).

---

## Pre-Deployment Checklist (Do These 3 Things First!)

### 1. Push Code Safely to GitHub
Your `.gitignore` already protects `backend/.env`, `frontend/.env`, `venv/`, `node_modules/`, and generated audio files. Verify before pushing:
```bash
cd ~/FYP-1
git status
# Make sure backend/.env and frontend/.env do NOT appear in git status!
git add .
git commit -m "Hum2Tune Studio v2.2 ready for deployment"
git push origin main
```

### 2. MongoDB Atlas Network Access
1. Log in to **MongoDB Atlas** → **Security → Network Access**.
2. Click **Add IP Address** → **Allow Access from Anywhere (`0.0.0.0/0`)** so your cloud server can reach the `axiora` database.

### 3. Clerk Authentication Allowed URL
- For live HTTPS domains: open **Clerk Dashboard → Configure → Domains** (or **Paths / Allowed Origins**) and register your deployed URL (e.g., `https://your-app.onrender.com` or `https://your-space.hf.space`).
- Note: Microphone recording (`navigator.mediaDevices.getUserMedia`) **only works on `localhost` or `HTTPS`** in browsers — all cloud hosts below provide free automatic HTTPS!

---

## Option 1: Hugging Face Spaces (100% Free, 16 GB RAM — Best for Audio ML)
> Free Render/Railway tiers have only 512 MB RAM, which can run tight with `librosa` + `chromadb` + `onnxruntime`. **Hugging Face Spaces gives 16 GB RAM FREE** for Docker apps!

1. Create a free account at [huggingface.co](https://huggingface.co) → **New Space**.
2. Choose:
   - **Space Name:** `hum2tune-studio`
   - **SDK:** **Docker** (Blank)
   - **Hardware:** **CPU basic (16 GB RAM, Free)**
3. Go to **Space Settings → Variables and secrets** and add these **4 Secrets**:
   - `CLERK_PUBLISHABLE_KEY` = `pk_test_...`
   - `CLERK_SECRET_KEY` = `sk_test_...`
   - `JWT_SECRET` = `<your jwt secret>`
   - `MONGO_URL` = `<your mongodb+srv://... connection string>`
   And add 1 **Variable**:
   - `PORT` = `7860` (Hugging Face Spaces exposes Docker apps on port `7860` by default).
4. Push your `~/FYP-1` repo to the Hugging Face Space git remote:
   ```bash
   git remote add hf https://huggingface.co/spaces/<YOUR_USERNAME>/hum2tune-studio
   git push hf main
   ```
5. Wait ~3–4 minutes for Docker build → open `https://<YOUR_USERNAME>-hum2tune-studio.hf.space`!

---

## Option 2: Render / Railway (Deploy Directly from GitHub)

### On Railway (Recommended PaaS, plenty of RAM)
1. Push `~/FYP-1` to GitHub.
2. Go to [railway.app](https://railway.app) → **New Project → Deploy from GitHub repo**.
3. Railway automatically detects your `Dockerfile`.
4. Go to **Variables** and add:
   - `CLERK_PUBLISHABLE_KEY`
   - `CLERK_SECRET_KEY`
   - `JWT_SECRET`
   - `MONGO_URL`
   - `PORT=8000`
5. Go to **Settings → Networking → Generate Domain** to get your live HTTPS link!

### On Render
1. Go to [render.com](https://render.com) → **New + → Web Service** → connect your GitHub repo.
2. Select **Environment: Docker** (uses your root `Dockerfile`).
3. Add the same 4 Environment Variables (`CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `JWT_SECRET`, `MONGO_URL`).
4. *(Tip: Select at least the Starter 512MB+ or Standard 2GB plan if running heavy multi-user requests simultaneously.)*

---

## Option 3: Ubuntu Cloud VPS (AWS EC2 / DigitalOcean / Azure) with Docker + HTTPS

1. **SSH into your Ubuntu VM (minimum 2 GB RAM recommended):**
   ```bash
   sudo apt update && sudo apt install -y docker.io nginx certbot python3-certbot-nginx git
   git clone <YOUR_GITHUB_REPO_URL> hum2tune
   cd hum2tune
   ```
2. **Create `backend/.env`** on the server with your 4 keys (`CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `JWT_SECRET`, `MONGO_URL`).
3. **Build & Run Container:**
   ```bash
   sudo docker build -t hum2tune-studio .
   sudo docker run -d --name hum2tune --restart always -p 8000:8000 --env-file backend/.env hum2tune-studio
   ```
4. **Configure Nginx Reverse Proxy + Free SSL (HTTPS):**
   ```nginx
   server {
       server_name yourdomain.com;
       client_max_body_size 25M;
       location / {
           proxy_pass http://127.0.0.1:8000;
           proxy_set_header Host $host;
           proxy_set_header X-Real-IP $remote_addr;
       }
   }
   ```
   Then enable HTTPS (required for microphone recording!):
   ```bash
   sudo certbot --nginx -d yourdomain.com
   ```
