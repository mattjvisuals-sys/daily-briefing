# Daily Briefing — Matt Johnson

A personal daily task briefing page that pulls your top 3 priorities from Asana every morning.

## Deploy to Vercel

### 1. Push to GitHub
```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/YOUR_USERNAME/daily-briefing.git
git push -u origin main
```

### 2. Import to Vercel
1. Go to vercel.com → New Project
2. Import your `daily-briefing` GitHub repo
3. Click Deploy (default settings work fine)

### 3. Add Environment Variables
In Vercel dashboard → Project → Settings → Environment Variables, add:

| Key | Value |
|-----|-------|
| `ANTHROPIC_API_KEY` | your key from console.anthropic.com |

### 4. Redeploy
After adding env vars, go to Deployments → Redeploy.

## Local Development
```bash
cp .env.example .env.local
# Add your API key to .env.local
npm install
npm run dev
```
