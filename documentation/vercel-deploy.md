# CampusVerse — Vercel Deployment (Free Tier)

## 1. Push to GitHub

```bash
git init
git add .
git commit -m "Initial CampusVerse commit"
git remote add origin https://github.com/your-username/campusverse.git
git push -u origin main
```

## 2. Import to Vercel

1. Go to https://vercel.com and log in (free tier).
2. Click "Add New Project" and import your GitHub repo.
3. Select the `frontend` directory as the root directory.
4. Add environment variables:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
5. Click Deploy.

## 3. Custom Domain (Optional)

In Vercel: **Settings > Domains**
- Add your custom domain
- Vercel provides automatic SSL

## 4. Redeploy on Changes

Vercel auto-deploys on every push to your connected branch.

## Free Tier Limits

- 100 GB bandwidth/month
- Unlimited personal/hobby projects
- Automatic SSL and global CDN
