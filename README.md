# Uchaai — Himalayan Village Homestay Platform

> *"Don't Just Visit the Himalayas. Live the Himalayan Life."*

Uchaai connects travellers with traditional families across **Uttarakhand** and **Himachal Pradesh** for authentic village homestays, homemade regional cuisine, and voluntary cultural experiences.

## Architecture & Stack
- **Frontend**: React 19 + TypeScript + Vite + Tailwind CSS v4 + React Router
- **Authentication**: Firebase Authentication (Google Sign-In + Email/Password + Password Reset + Email Verification)
- **Database**: Cloud Firestore (`firebase-blueprint.json`, `firestore.rules`, `firestore.indexes.json`)
- **Storage**: Firebase Storage (`storage.rules`) for host property photography

## Key Implemented Capabilities
- **Homepage & Discovery**: Destination/date/guest search, multi-facet homestay filters (state, village, category, price, room type, traditional meals, facilities, cultural experiences, rating).
- **Himalayan Villages**: 14 destination guides across Uttarakhand (Munsiyari, Sarmoli, Mana, Chopta, Khirsu, Kanatal, Jaunsar-Bawar, Kumaon) and Himachal Pradesh (Tirthan Valley, Jibhi, Spiti Valley, Naggar, Kalpa & Kinnaur, Chitkul).
- **Cultural Experiences**: All 12 experiential categories with host safety notes and voluntary family consent.
- **Regional Cuisine**: Dedicated showcase for Uttarakhand (`Kafuli`, `Phaanu`, `Chainsoo`, `Mandua Roti`, `Jhangora Kheer`, `Aloo Ke Gutke`) and Himachal (`Siddu`, `Dham`, `Madra`, `Chha Gosht`, `Babru`) linked strictly to host-confirmed stays.
- **Request-Based Booking System**: Date-overlap prevention, optional cultural experience add-ons, host accept/reject/alternative-dates workflow, and booking completion tracking.
- **Real-Time Messaging & 6-Category Reviews**: Participant-scoped Firestore chat threads and verified post-stay reviews.
- **Dashboards**: Traveller Dashboard, Host Studio Dashboard, and Admin Moderation Console.

## Firebase Setup Notes
1. Firebase client config is loaded from `firebase-applet-config.json`.
2. Deploy Firestore rules (`firestore.rules`), composite indexes (`firestore.indexes.json`), and Storage rules (`storage.rules`) to your Firebase project.
3. To enable Email/Password sign-up alongside Google Sign-In, enable **Authentication → Sign-in method → Email/Password** in your Firebase Console.
4. Keep `.env.local` and private credentials out of version control (already excluded via `.gitignore`).

## Local Development & Deployment
```bash
npm install
npm run dev       # Starts Vite on port 3000
npm run lint      # TypeScript strict check
npm run build     # Production build to dist/
```

For GitHub & Vercel deployment, push the repository to GitHub (excluding `.env.local`) and connect it to Vercel with build command `npm run build` and output directory `dist`.
