# Online Class — School Learning Platform

A React + Vite classroom application hosted on GitHub Pages and powered by Firebase.

## Included features

- Email/password registration and sign-in.
- Google sign-in (enable the Google provider in Firebase Authentication).
- Student, teacher and administrator roles.
- Grade-based subject discovery for students.
- Teacher subject workspaces.
- Lesson publishing with text content and PDF/image/video attachments.
- Administrator tools for user roles, student grades and subject management.
- Firebase Firestore and Storage security rules.
- Responsive layout and GitHub Pages deployment workflow.

## Technology

- React 18
- Vite 5
- Firebase Web SDK 10
- Firebase Authentication
- Cloud Firestore
- Cloud Storage
- GitHub Pages + GitHub Actions

## Firebase project setup

This repository is configured for the Firebase project `online-class-5b981`.

In Firebase Console:

1. Enable **Authentication → Email/Password**.
2. Enable **Authentication → Google** if Google sign-in is required.
3. Create the **Cloud Firestore** database.
4. Create the **Cloud Storage** bucket.
5. Publish the repository's `firebase.rules` as Firestore rules.
6. Publish the repository's `storage.rules` as Storage rules.
7. Add the authorized GitHub Pages domain `alpha791.github.io` under Authentication → Settings → Authorized domains.

The Firebase web configuration in `src/firebase.js` is client-side configuration. It is not an admin credential. Restrict the API key in Google Cloud Console to the required website referrers and APIs.

## First administrator

New self-registered accounts are always created with the `student` role. This is intentional: visitors must not be able to make themselves administrators.

After registering your own account:

1. Open Firebase Console → Firestore Database.
2. Open the `users` collection.
3. Open the document whose ID matches your Firebase Authentication user UID.
4. Change its `role` field from `student` to `admin`.
5. Set the `grade` field to `1` if you also want a grade value on the profile.

Sign out and sign in again. The Administration link will then appear.

Administrators can promote other accounts to teacher or administrator from the Admin Panel.

## Run locally

Requires Node.js 20 or later.

```bash
npm install
npm run dev
```

Create a production build:

```bash
npm run build
npm run preview
```

## GitHub Pages deployment

The Vite base path is configured as `/online_class/`. The GitHub Actions workflow in `.github/workflows/deploy.yml` builds the project and deploys the `dist` directory to GitHub Pages whenever changes are pushed to `main`.

In GitHub repository settings, set **Pages → Build and deployment → Source** to **GitHub Actions**.

Live site: https://alpha791.github.io/online_class/

## Important security notes

- Never put Firebase service-account keys or Admin SDK credentials in this frontend repository.
- Firestore and Storage rules are the actual access controls; hiding buttons in React is not security.
- New accounts cannot assign themselves privileged roles.
- Review and test the rules in the Firebase Rules Playground before using real student information.
- The current classroom app is a client-side application. It does not include a trusted server for sensitive grading workflows, payment processing or privileged administrative automation.
