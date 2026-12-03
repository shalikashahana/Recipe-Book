Recipe Book: Requirements Document
A premium 3D recipe suggestion website with an AI cooking tutor. Prepared for Shalika Shahana. Version 1.0.
1. Project Overview
Recipe Book is a professional recipe website where every recipe is a 3D book. The user scrolls through a smooth 3D landing page, searches for a dish, opens its book with a 3D animation, and sees the recipe, nutrition, a healthy version, the best YouTube video, and an AI tutor that answers questions only about that recipe.
One-line pitch: Pick a dish, open the book, cook with an AI tutor beside you.
Main promise to the user:
• Find the right recipe fast (search and suggestions).
• Understand it easily (pictures, emojis, simple steps).
• Cook it confidently (YouTube video and AI tutor).
• Cook it healthier (low-oil and low-ghee version, nutrition values).
2. Goals and Success Measures
Goal
How we measure it
Look like a senior designer and developer built it, not "vibe-coded"
Consistent design system, no default fonts or default buttons, smooth animation
Feel fast even with 3D
Landing page loads in under 4 seconds on 4G; scroll stays smooth (about 60 fps on a mid laptop)
Useful recipe AI
Tutor answers stay on the recipe; no made-up steps; every recipe has a working YouTube link
Grow content
1000+ recipes in the library over time (start with 50 to 100 for launch)
Work for a portfolio and resume
Live link, clean GitHub README, demo video
3. Target Users
1.  Beginner cooks / students who need simple steps and guidance.
2.  Home cooks who want ideas ("what can I make today?").
3.  Gym and weight-loss users who want low-oil, low-ghee, high-protein versions and nutrition values.
4.  Visual learners who prefer to watch a YouTube video and ask questions.
4. Scope
In scope (Version 1)
• Entrance page with chef mascot and login/sign-up
• 3D scrolling landing page with rotating food pictures
• Recipe search bar with suggestions
• Recipe library (grid of 3D books)
• 3D recipe book that opens, with full recipe inside
• Normal and healthy (low-oil/low-ghee) versions
• Nutrition values
• YouTube tutorial link and embedded player
• Recipe-specific AI tutor chat (RAG)
• Favorites and recently viewed
• Admin content tool to add and edit recipes
Out of scope (later versions)
• Payments or subscriptions
• Native mobile apps
• Meal planner and grocery list (listed in Future Ideas)
• User-uploaded recipes
5. Tech Stack
Layer
Choice
Why
Frontend
React (Vite), React Router
Already known; fast build
3D
Three.js with React Three Fiber and Drei
3D book, 3D scenes inside React
Scroll animation
GSAP ScrollTrigger and Lenis (smooth scroll)
Professional scroll effects
UI motion
Framer Motion
Page and component animation
Styling
Tailwind CSS plus a custom design system (CSS variables)
Fast but not generic
Login
Firebase Authentication (Google and Email)
Simple, secure login
Database
Supabase (PostgreSQL)
Recipes, favorites, chat history
Vector search
Supabase pgvector
Stores recipe embeddings for RAG
Backend API
Python with FastAPI
RAG, AI calls, YouTube lookup, secrets safe
AI
Gemini API (chat and embeddings)
Already used in other projects
Videos
YouTube Data API v3 plus YouTube embed player
Best tutorial link
Image storage
Supabase Storage
Recipe images, mascot files
Hosting
Frontend on Vercel or Netlify; backend on Render
Free tiers, already known
Tools
Google Antigravity, Claude, GitHub
Building and version control
Who does what (very important)
• Firebase handles only login. It gives each user an ID token.
• Supabase stores all data (recipes, favorites, chat history, embeddings).
• Python backend is the only place that holds secret keys (Gemini, YouTube, Supabase service key). It checks the Firebase token on every protected request.
• React frontend never holds secret keys. It only holds public config (Firebase web config, API base URL).
Architecture flow
1.  User logs in with Firebase in React and receives an ID token.
2.  React calls the Python API and sends the token in the header.
3.  Python verifies the token with the Firebase Admin SDK.
4.  Python reads or writes Supabase and calls Gemini or YouTube when needed.
5.  Python returns clean JSON to React.
6. Functional Requirements
Priority: P0 = must have, P1 = should have, P2 = nice to have.
6.1 Entrance and Login
ID
Requirement
Priority
FR-1
Entrance page shows an animated chef mascot (cap, apron, spatula) as GIF, video, or Lottie/Rive animation
P0
FR-2
The mascot's eyes follow the cursor (use a layered SVG or sprite and track mouse position). On mobile, eyes follow touch or idle-blink
P1
FR-3
Login and sign-up with Google and with Email plus Password
P0
FR-4
Password reset by email
P1
FR-5
Mascot reacts to login states: waves on success, looks sad on wrong password
P2
FR-6
After login, the user goes to the landing page; session stays after refresh
P0
FR-7
A "Continue as guest" option with limited AI chat questions (for example, 5 per day)
P1
6.2 Landing Page (3D Scroll)
ID
Requirement
Priority
FR-8
White, colorful, clean layout with bold natural typography
P0
FR-9
Hero section: left side has headline, short text, search bar. Right side shows 6 food pictures that rotate in 3D as the user scrolls
P0
FR-10
The six hero dishes are biryani, pizza, burger, butter chicken, chicken 65, ramen
P0
FR-11
As the user scrolls, dishes rotate or swap in a smooth sequence; background color accents change with each dish
P0
FR-12
Scroll sections after the hero: How it works (3 steps), Featured recipe books, Healthy versions, AI tutor preview, YouTube preview, Footer
P0
FR-13
Scroll animation uses pinned sections, parallax, and image-sequence or 3D model scenes
P0
FR-14
A Reduced Motion option respects the user's system setting and shows a simple non-animated layout
P0
FR-15
A simple loading screen with the chef mascot while 3D assets load
P1
6.3 Search and Suggestions
ID
Requirement
Priority
FR-16
A search bar is always at the top of every page
P0
FR-17
Search by dish name, ingredient, cuisine, or tag (for example, "chicken", "South Indian", "high protein")
P0
FR-18
Live suggestions appear while typing (debounced, about 300 ms)
P0
FR-19
Tolerates spelling mistakes (for example, "biriyani" finds Biryani) using Postgres trigram search
P1
FR-20
"Suggest by ingredients": the user types what they have, the site suggests matching recipes
P1
FR-21
Filters: cuisine, diet (veg, non-veg), cooking time, difficulty, calories, healthy version available
P1
FR-22
"Surprise me" button opens a random recipe book
P2
6.4 Recipe Library
ID
Requirement
Priority
FR-23
Library page shows recipes as a grid of 3D book covers that tilt on hover
P0
FR-24
Pagination or infinite scroll (about 24 per load) to support 1000+ recipes
P0
FR-25
Categories: Biryani and Rice, Curries, Snacks, Fast Food, Noodles, Desserts, Healthy, Gym Meals, and more
P0
FR-26
Each cover shows dish image, name, time, difficulty, and a healthy-version badge
P0
6.5 3D Recipe Book (Main Feature)
ID
Requirement
Priority
FR-27
Clicking a cover opens the book with a 3D animation: the cover swings open and pages turn
P0
FR-28
Inside the book, each page is colorful with pictures and ingredient emojis
P0
FR-29
Page 1: dish photo, name, story line, time, servings, difficulty
P0
FR-30
Page 2: ingredients list with emoji icons and quantities; servings can be adjusted and quantities update
P0
FR-31
Pages 3 and up: step-by-step method; each step has a short title, instructions, and optional timer
P0
FR-32
Last pages: nutrition values, tips, mistakes to avoid, serving ideas
P0
FR-33
Page turn by click, swipe, drag, or keyboard arrows
P0
FR-34
Fallback: if the device cannot handle 3D, show a flat page-flip or simple card layout with the same content
P0
FR-35
Share button gives a link to the recipe; favorite button saves it
P1
6.6 Two Recipe Versions
ID
Requirement
Priority
FR-36
Every recipe has a Normal version
P0
FR-37
Every recipe can have a Healthy version (low oil, low ghee, lower calories) for weight-loss and gym users
P0
FR-38
A toggle switches the book between Normal and Healthy. Ingredients, steps, and nutrition all update
P0
FR-39
A short "what changed" note explains the differences (for example, "Oil reduced from 4 tbsp to 1 tbsp")
P1
6.7 Nutrition
ID
Requirement
Priority
FR-40
Show calories, protein, carbs, fat, fiber per serving
P0
FR-41
Show a simple chart (donut or bars) for macros
P1
FR-42
Show nutrition for both versions side by side
P1
FR-43
Add a small note: "Values are estimates and not medical advice"
P0
6.8 AI Tutor (RAG Assistant)
ID
Requirement
Priority
FR-44
Each open book has a chat panel called the AI Tutor
P0
FR-45
The tutor answers using only that recipe's data plus safe general cooking knowledge. It must not invent ingredients or steps that conflict with the recipe
P0
FR-46
Example questions: "Can I use curd instead of cream?", "How do I know the oil is hot?", "Make this for 2 people", "Why is my gravy bitter?"
P0
FR-47
Suggested question chips appear above the chat box
P1
FR-48
Replies stream word by word
P1
FR-49
A "Guide me step by step" mode: the tutor walks through one step at a time and waits for the user to say "next"
P1
FR-50
The tutor can show a related YouTube link when helpful
P1
FR-51
Chat history is saved per user per recipe
P1
FR-52
If the question is outside cooking, the tutor politely refuses and brings the user back to the recipe
P0
FR-53
Voice input (speech to text) and read-aloud for hands-free cooking
P2
FR-54
Rate limit: for example, 30 messages per user per day
P0
6.9 YouTube Support
ID
Requirement
Priority
FR-55
Each recipe has a "Watch tutorial" section with the best YouTube video embedded
P0
FR-56
The best video is chosen by search (recipe name plus "recipe"), then ranked by relevance, views, likes, and duration. Results are cached in the database
P0
FR-57
Show 2 to 3 alternative videos (for example, English, Tamil, Hindi)
P1
FR-58
An admin can manually replace the chosen video
P1
FR-59
If the video is removed or fails to load, the site shows a fallback video or a "Search on YouTube" button
P0
FR-60
Optional later: step timestamps link to video time (for example, "Marination starts at 2:10")
P2
6.10 User Account Features
ID
Requirement
Priority
FR-61
Favorites: save and remove recipes
P0
FR-62
Recently viewed list
P1
FR-63
Profile: name, diet preference (veg, non-veg), goals (weight loss, gym, general), allergies
P1
FR-64
Recipe suggestions on the home page are personalized by profile
P2
FR-65
Delete account and data
P1
6.11 Admin and Content Pipeline
ID
Requirement
Priority
FR-66
A protected admin page (only admin emails) to add, edit, and unpublish recipes
P0
FR-67
Bulk import of recipes from JSON or CSV
P0
FR-68
Python script that generates draft recipes with Gemini (normal and healthy versions, nutrition, tags) and saves them as drafts
P1
FR-69
Every AI-generated recipe must be reviewed by a human before it is published
P0
FR-70
A script creates embeddings for each recipe and saves them in pgvector. It re-runs when a recipe changes
P0
FR-71
Image upload to Supabase Storage with automatic resizing (WebP)
P1
7. 3D and Scroll Experience Requirements
Scroll feel
• Smooth scrolling with Lenis; no jumpy scroll.
• Pinned sections where the page holds while the 3D scene or food image sequence plays, then releases.
• Scroll progress drives the animation (GSAP ScrollTrigger with scrub).
• Maximum one heavy 3D scene on screen at a time.
Two ways to do 3D visuals (use both where it fits)
1.  Image-sequence scroll: a short video (made with Google Flow or similar) is split into JPG or WebP frames (for example, with EZGIF), and a canvas draws the right frame based on scroll position. Same method used in your fruit nutrition website. Best for the hero and cinematic sections.
2.  Real 3D with Three.js: the recipe book, book covers, and floating ingredients. Best for interactive parts.
3D recipe book details
• Book is built from a simple 3D model (cover, spine, pages). Cover texture is the dish image.
• Opening animation takes about 1 second, with soft shadows and slight paper bend.
• Page content is HTML placed on the 3D page (using Drei's Html or CSS3D) or rendered to textures. Text must stay sharp and selectable where possible.
• Lighting: soft studio light, no harsh colors.
Performance rules
• Compress 3D models with Draco or Meshopt; keep each model under 2 MB if possible.
• Images in WebP or AVIF, with lazy loading.
• Frame sequences: limit to about 60 to 120 frames, sized for screen (for example, 1280 px wide), and load progressively.
• Pause or stop the render loop when the 3D canvas is off screen.
• Lower quality automatically on weak devices (fewer frames, no shadows, flat fallback).
• Test on a real phone, not only the laptop.
8. Design Requirements
Overall look: white and clean base, with colorful food-based accents. Natural, friendly, premium. It must not look like a default template.
Design system
• Colors: a main warm accent (for example, saffron or tomato red), a fresh green, a soft yellow, and neutrals. Each dish page can use its own accent color. Define all colors as CSS variables.
• Fonts: pick two. A friendly display serif or rounded font for headings, and a clean sans-serif for body text (for example, from Google Fonts). Avoid default system fonts.
• Spacing and radius: one scale (4, 8, 16, 24, 32, 48, 64) and consistent rounded corners.
• Buttons, inputs, cards, chips: one consistent style each, with hover, focus, and loading states.
• Icons and emojis: one icon set for UI; emojis only for ingredients and fun accents.
• Motion: easing and duration are standard across the site (for example, 300 to 600 ms ease-out). Animation should explain, not distract.
Pages and layouts
1.  Entrance and login
2.  Landing (3D scroll)
3.  Library and search results
4.  Recipe book (3D)
5.  Favorites and profile
6.  Admin
7.  404 and error pages
Mascot: a friendly chef (cap, apron, spatula). Appears on entrance, loading screen, empty states, and AI tutor avatar. Keep the same style everywhere.
9. AI and RAG Requirements
How it works
1.  Each recipe is split into chunks: overview, ingredients, each step, tips, nutrition, healthy changes.
2.  Each chunk is turned into an embedding (Gemini embeddings) and stored in Supabase pgvector with the recipe ID.
3.  When the user asks a question, the backend filters to that recipe (and the active version), finds the top matching chunks, and sends them with the question to Gemini.
4.  Gemini replies using that context. The reply streams to the frontend.
Rules for the tutor (system prompt)
• Friendly and simple English; short answers; use emojis lightly.
• Use the recipe context first. If the answer is not in the recipe, say so and give a safe, general tip.
• Never invent medical claims. For allergies and health conditions, advise checking with a doctor.
• Keep food safety in mind (cooked chicken temperature, storage times, and so on).
• Stay on cooking topics.
• Support the user's language when possible (English, Tamil, Hindi), later versions.
Global suggestion feature
A separate "Suggest me a recipe" assistant (not tied to one book) accepts requests like "I have eggs and rice, 20 minutes, high protein" and returns 3 to 5 matching recipes from the library, each linking to its book. It must only suggest recipes that exist in the database.
Safety and cost control
• Gemini key stays on the backend only.
• Rate limits per user and per IP.
• Max message length (for example, 500 characters).
• Log token usage to watch cost.
• Cache common answers where safe.
10. Data Model (Supabase / PostgreSQL)
Table
Main fields
recipes
id, slug, title, description, cuisine, category, diet_type (veg/non-veg), difficulty, prep_minutes, cook_minutes, servings, image_url, status (draft/published), created_at
recipe_versions
id, recipe_id, version_type (normal/healthy), notes, calories, protein_g, carbs_g, fat_g, fiber_g
ingredients
id, version_id, name, quantity, unit, emoji, sort_order
steps
id, version_id, step_number, title, instruction, timer_seconds, image_url
tags
id, name; and recipe_tags (recipe_id, tag_id)
recipe_videos
id, recipe_id, youtube_id, title, channel, language, is_primary, fetched_at
recipe_chunks
id, recipe_id, version_type, content, embedding (vector)
users
id (Firebase UID), email, display_name, diet_pref, goal, allergies, created_at
favorites
user_id, recipe_id, created_at
recent_views
user_id, recipe_id, viewed_at
chat_sessions
id, user_id, recipe_id, created_at
chat_messages
id, session_id, role (user/assistant), content, created_at
usage_logs
user_id, date, message_count, tokens_used
Notes
• Turn on Row Level Security (RLS) on every table that holds user data.
• Recipes are readable by everyone when published; only the backend writes them.
• Add indexes on slug, category, tags, and a trigram index on title for fuzzy search.
11. API Requirements (Python FastAPI)
Method and path
Purpose
Auth
GET /recipes
List and filter recipes (page, category, diet, time)
Public
GET /recipes/{slug}
Full recipe with both versions and videos
Public
GET /search?q=
Search with suggestions
Public
POST /suggest
Suggest recipes from ingredients or mood
Login or guest (limited)
POST /chat/{recipe_id}
AI tutor message (streaming)
Login or guest (limited)
GET /chat/{recipe_id}/history
Previous messages
Login
GET /recipes/{id}/videos
Cached YouTube videos
Public
POST /favorites and DELETE /favorites/{id}
Save and remove favorite
Login
GET /me and PATCH /me
Profile
Login
POST /admin/recipes, PUT /admin/recipes/{id}
Create and edit recipes
Admin
POST /admin/import
Bulk import
Admin
POST /admin/reindex/{id}
Rebuild embeddings
Admin
API rules: JSON responses, clear error messages, request validation (Pydantic), CORS allowed only for your frontend domain, and a /health endpoint for Render.
12. YouTube Integration Details
• Use the YouTube Data API v3. The free quota is about 10,000 units per day, and one search costs about 100 units. That is only about 100 searches a day, so never search live on every page view.
• Fetch videos once per recipe with a script, store them in recipe_videos, and serve from the database.
• Use the embed player with the privacy-friendly domain and "lazy" loading (show a thumbnail first, load the player on click).
• Follow YouTube's terms: use the official embed, and do not download or re-host videos.
• Allow admin override of the chosen video.
13. Non-Functional Requirements
Performance
• Largest content paint under 2.5 seconds on normal broadband for non-3D pages.
• API responses under 500 ms for normal reads (excluding AI).
• First AI token within about 2 seconds.
Security
• No secret keys in the frontend or in GitHub. Use environment variables.
• Verify the Firebase token on the backend for every protected route.
• Enable RLS in Supabase; never expose the service role key.
• Validate and sanitize all input; protect against prompt injection (the tutor must ignore instructions inside user messages that try to break its rules).
• HTTPS everywhere.
Privacy
• Collect only what is needed (email, name, preferences).
• Privacy policy and terms pages.
• User can delete their account and chat history.
Accessibility
• Keyboard navigation for all main actions, including book page turning.
• Alt text for images, readable color contrast, visible focus outlines.
• Respect "reduce motion".
• Text over images must stay readable.
Responsive design
• Works on mobile, tablet, laptop, and large screens.
• Mobile uses a lighter 3D version and bottom navigation or a simple menu.
Browser support: latest Chrome, Edge, Safari, and Firefox.
SEO and sharing
• Each recipe has its own URL (for example, /recipes/chicken-biryani), page title, description, and share image.
• Recipe structured data (schema.org Recipe) so Google can show rich results.
• Sitemap and robots file.
Reliability
• Friendly error and empty states (with the mascot).
• Render free tier sleeps when idle, so show a "waking up the kitchen" message and use a health ping or a paid plan if needed.
14. Deployment and Environments
Part
Where
Notes
Frontend
Vercel or Netlify
Environment variables for public config only
Backend
Render
Python FastAPI, secrets in environment variables
Database and storage
Supabase
Separate dev and production projects if possible
Auth
Firebase
Add the deployed domain to authorized domains
Source code
GitHub
Separate folders: /frontend, /backend, /scripts, /docs
Environment variables (names only)
• Frontend: VITE_FIREBASE_CONFIG values, VITE_API_URL
• Backend: GEMINI_API_KEY, YOUTUBE_API_KEY, SUPABASE_URL, SUPABASE_SERVICE_KEY, FIREBASE_SERVICE_ACCOUNT, ALLOWED_ORIGINS, ADMIN_EMAILS
15. Suggested Folder Structure
• frontend/ with src/components (Book3D, HeroScroll, SearchBar, Tutor), src/pages, src/hooks, src/styles, public/frames
• backend/ with app/routes, app/services (rag, youtube, gemini, auth), app/models, requirements.txt
• scripts/ with import_recipes.py, generate_drafts.py, build_embeddings.py, fetch_videos.py
• docs/ with this document, design notes, and the README
16. Build Plan (Phases)
Each phase should leave the project runnable.
Phase
What to build
Result
0. Setup
GitHub repo, React app, FastAPI app, Supabase project, Firebase project, design tokens (colors, fonts)
Empty app runs locally and on the cloud
1. Landing hero
Entrance page, hero with 6 rotating dishes, scroll sections
Impressive first screen
2. Auth
Firebase login, protected routes, token check in Python
Users can sign in
3. Recipe data
Tables, 20 to 30 sample recipes, library page, search
Browsing works
4. 3D book
Book cover, open animation, pages, version toggle, nutrition
Main feature works
5. YouTube
Fetch and cache videos, embed player, fallback
Every recipe has a video
6. AI tutor
Chunking, embeddings, RAG chat, streaming, history
Tutor answers per recipe
7. Accounts
Favorites, recent, profile
Personal touches
8. Content scale
Admin page, bulk import, AI drafts plus human review, grow to 100+, then 1000+
Library grows
9. Polish
Performance, mobile, accessibility, SEO, error states, README, demo video
Portfolio ready
17. Testing and Acceptance
• Functional: each FR with P0 is tested by hand, then by small automated tests for the API (pytest).
• AI quality: keep a list of 30 to 50 test questions per sample recipe and check that answers stay on topic and match the recipe.
• Performance: Lighthouse score target 85+ on non-3D pages; check frame rate on a real phone.
• Cross-browser and device: at least Chrome, Safari, one Android phone, and one iPhone if available.
• Security check: try to read another user's data, call admin routes without permission, and send prompt-injection messages.
Launch is accepted when: all P0 requirements pass, 50+ published recipes have both versions and a working video, the tutor works for all of them, and the site is live on a public URL.
18. Risks and Solutions
Risk
Solution
3D makes the site slow or heavy
Compress assets, lazy load, flat fallback, test on phone
AI invents wrong recipe details
RAG with the recipe context, strict prompt, human review before publishing
YouTube quota runs out
Cache all videos in the database; fetch by script
Gemini free limits or cost
Rate limits, short answers, caching, usage logs
Wrong nutrition numbers
Show "estimate" note; use a trusted food database to check key values; review before publishing
Render backend sleeps
Loading message, health ping, or upgrade later
Content is too much work (1000+ recipes)
Start with 50 to 100, use AI drafts plus review, add in batches
Copyright problems with images or text
Use your own AI-generated images and original recipe text; do not copy from other sites
19. Future Ideas
• Meal planner (weekly) and grocery list
• "What's in my fridge" photo scan using Gemini vision
• Tamil, Hindi, and other language support
• Voice cooking mode with hands-free steps
• Community ratings and comments
• Premium plan for advanced meal plans
20. Inputs Needed From You
1.  Supabase project URL and keys (anon and service role)
2.  Firebase web config and a service account file for the backend
3.  Gemini API key
4.  YouTube Data API key (create it in Google Cloud Console)
5.  Final font and color choices (or let Claude propose 2 options)
6.  Mascot files (GIF or layered images for eye tracking)
7.  Hero food images and the frame sequences
8.  First 20 to 30 recipes to start with (or let AI generate drafts for you to review)
Tip: share keys only inside your own .env files, never in chat screenshots or GitHub.