# Hum2Tune Studio: Authentication, RBAC, MongoDB Logs & Product Branding Plan

## 1. Objectives & Strict Constraints
- **Zero changes to existing internal AI/ML & mixing logic:** `audio_processor.py`, `pitch_detector.py`, `scale_snapper.py`, `emotion_detector.py`, `harmony_rag.py`, `synthesizer.py`, and `mixer.py` remain completely intact.
- **Clerk Authentication + MongoDB (`axiora`) Persistence:** Secure JWT verification via Clerk JWKS + Clerk Backend API user sync into MongoDB Atlas.
- **Role-Based Access Control (RBAC):**
  - **`master_admin` (Permanent):** `kiransumit2232@gmail.com` — seeded permanently on startup (`is_master: true`). Cannot be deleted, suspended, or demoted by anyone (strict `403 Forbidden` backend enforcement). Full access to Music Studio + Admin Console.
  - **`admin`:** Full access to Music Studio (everything a user can do) + Admin Console (view all audit/activity logs, view all users, promote users to `admin`, manage standard users — cannot touch `master_admin`).
  - **`user`:** Full access to Music Studio (record, multi-model pitch, RAG harmony, multi-track mixing, downloads) + personal generation history. Blocked from Admin endpoints (`403 Forbidden`).
- **Genuine Product Branding:**
  - Remove all Gemini-style sparkle icons (`Sparkles`) and Vite/React boilerplate logos (`favicon.svg`, `vite.svg`, `react.svg`, `hero.png`).
  - Introduce custom **Hum2Tune Studio** SVG wave-note logo, cohesive Obsidian/Cyan/Indigo/Gold dark studio theme, branded Sign-In/Sign-Up landing page, and polished navigation bar with Studio / Admin switcher.

---

## 2. Backend Implementation (`backend/src/`)
1. **`database.py`:** MongoDB Atlas connection manager (`pymongo`), index creation, automatic permanent seeding of Master Admin (`kiransumit2232@gmail.com`), user sync/upsert, activity log writer (`log_activity`), generation history saver, and admin query helpers.
2. **`auth.py`:** Clerk JWT verifier (`PyJWKClient` against Clerk JWKS), Clerk user profile resolver (fetches verified email/name via Clerk Secret Key API on first login and caches in MongoDB), and FastAPI dependencies:
   - `get_current_user` (any authenticated `user`, `admin`, or `master_admin`)
   - `require_admin` (`admin` or `master_admin` only)
3. **`main.py` additions:**
   - `GET /api/auth/config` (exposes Clerk Publishable Key safely to frontend)
   - `GET /api/auth/me` (syncs Clerk user to MongoDB, logs login/session, returns role & profile)
   - `GET /api/my/history` (user's own generated tracks)
   - `GET /api/admin/overview` (KPI stats: users, admins, generations, logs)
   - `GET /api/admin/users` (list all users with roles & generation counts)
   - `POST /api/admin/users/role` (promote/demote role; blocks modifying `master_admin`)
   - `DELETE /api/admin/users/{email}` (delete standard user; blocks deleting `master_admin`)
   - `GET /api/admin/logs` (filterable audit & activity logs across logins, generations, remixes, role changes, and errors)
   - `GET /api/admin/generations` (all user generation records)
   - Protect `/api/process-humming` and `/api/remix` with `get_current_user` and log every generation/remix to MongoDB `activity_logs` & `generations`.

---

## 3. Frontend Implementation (`frontend/src/`)
1. **Branding & Theme Cleanup:**
   - Custom `frontend/public/favicon.svg` + `BrandLogo.jsx` (custom acoustic waveform + note badge).
   - Update `frontend/index.html` title & metadata.
   - Replace all `Sparkles` icons across `Navbar.jsx`, `InstrumentSelector.jsx`, `EmotionCard.jsx`, `RagHarmonyCard.jsx`, `StemMixerCard.jsx` with authentic studio audio icons (`AudioWaveform`, `Sliders`, `Music2`, `Disc3`, `Wand2`).
2. **Authentication Page (`AuthPage.jsx`):**
   - Product-grade split landing & authentication view using `@clerk/clerk-react` (`<SignIn />` / `<SignUp />` styled in dark Obsidian Studio theme), showcasing Hum2Tune Studio capabilities without requiring login to preview features.
3. **Admin Console (`AdminDashboard.jsx`):**
   - KPI summary cards (Users, Admins, Total Songs, Audit Events).
   - User & Role Management table with Master Admin protection lock (`👑 Master Admin — Protected`), Make Admin / Revoke Admin / Delete actions.
   - Live System & Audit Logs viewer with action filter (`ALL`, `AUTH`, `GENERATION`, `REMIX`, `ROLE_CHANGE`, `ERROR`) and email search.
   - Recent Generations monitor across all users.
4. **Unified Product Shell (`App.jsx` & `Navbar.jsx`):**
   - Role badge (`Master Admin`, `Admin`, `Creator`), Studio ↔ Admin Console switcher (for Admins & Master Admin), My History drawer/section, and Clerk `<UserButton />` + Sign Out.
