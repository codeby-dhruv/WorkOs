# Work OS

A WhatsApp-inspired shared team task management app built with React, TypeScript, Firebase, Tailwind CSS, Framer Motion, Zustand, React Router, image compression, and PWA support.

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and add your Firebase web app credentials.
3. Enable Firebase Authentication with Email/Password.
4. Create Firestore and Storage in your Firebase project.
5. Deploy `firestore.rules` and `storage.rules` from this repo.
6. Start the app:
   ```bash
   npm run dev
   ```

## Firebase Collections

- `users/{uid}`: profile metadata.
- `tasks/{taskId}`: shared task feed documents with embedded subtasks.

The UI reads all users and all tasks in real time. Only task owners can edit, delete, or change status.
