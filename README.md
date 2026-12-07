# ClubOS

Run your school club: members, events, attendance check-in and officer handoffs, with a look designed around what your club is about.

## Run it locally

```bash
npm install
npm run dev
```

## Publish

Pushing to `main` builds the site and deploys it to GitHub Pages (see `.github/workflows/deploy.yml`).
In the repository, set **Settings → Pages → Source** to **GitHub Actions** once.

## Notes

- Data is stored in each visitor's browser (localStorage). There is no shared server yet.
- AI club design works when ClubOS runs inside Claude; elsewhere it picks a look from keywords in the club description.
