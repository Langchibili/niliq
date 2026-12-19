# NILIQ web frontend

This is the Next.js app for queue admins and lecturers.

## Run a local production build

The project uses port `3014` for the frontend and port `1387` for the Strapi API.
To avoid starting a development server, build and run the production version:

```powershell
npm run build
npm start
```

Open [http://localhost:3014](http://localhost:3014).

API requests use `NEXT_PUBLIC_API_URL` when it is set; otherwise, the frontend
uses `http://localhost:1387`. Set the variable before `npm run build` when the
backend is hosted at a different address. Copy `.env.example` to `.env.local`;
for testing from another device, replace the example LAN IP with the PC's current
LAN IP and add the matching frontend origin to `backend/.env` as
`FRONTEND_ORIGINS`.

## Next.js resources

- [Next.js documentation](https://nextjs.org/docs)
- [Learn Next.js](https://nextjs.org/learn)
- [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying)
