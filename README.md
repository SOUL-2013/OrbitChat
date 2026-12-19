# OrbitChat

A responsive channel chat interface with a local preview and an optional Cloud Firestore connection.

## Preview

Open the folder in VS Code. Start a local static server and visit its address. For example, with Node.js installed, run `npx http-server .` in the terminal. Use the profile button to set your display name. Local preview messages are stored in the current browser and sync across its tabs.

## Firebase

The public repository deliberately omits the project-specific `firebase-config.js`. Copy `firebase-config.example.js` to that filename and supply the web app configuration for your own project. The app connects to Cloud Firestore when a project ID is present. The Firebase project and database are managed separately.

This prototype has no account identity or moderation features. Have the project reviewed and configured for your intended audience before making a shared database available. Do not use it for private conversations.

## Static hosting

Upload `index.html`, `styles.css`, and `app.js` to the website's document directory. Include your local `firebase-config.js` only if you intend to connect the deployed site to Firebase. The application also works in local preview mode without that file.
