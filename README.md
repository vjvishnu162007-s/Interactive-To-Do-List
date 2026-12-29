# Interactive To-Do List

A clean, responsive, and accessible Interactive To-Do List web application built for Internship Task 2 (Week 2). It uses only HTML5, CSS3, Vanilla JavaScript, and browser Local Storage — no frameworks, libraries, or build tools required.

## Features

- Add new tasks using the **Add** button or the **Enter** key.
- Displays all tasks with the newest task first.
- Edit tasks inline with **Save** and **Cancel** buttons (**Enter** saves, **Escape** cancels).
- Toggle tasks between completed and active states with a checked control, strikethrough, and muted styling.
- Delete tasks with a smooth exit animation.
- Automatically saves every change to browser Local Storage under the key `todoApp.tasks`.
- Restores saved tasks automatically on page refresh or browser restart.
- Safely handles missing, corrupted, or invalid Local Storage data without crashing.
- Inline validation for blank/whitespace-only tasks (max 200 characters).
- Mobile-first responsive design with keyboard accessibility, visible focus rings, `prefers-reduced-motion` support, and touch targets of at least 44 × 44 px.
- Premium 3D glassmorphism UI in a deep indigo/violet palette with cyan accents and inline SVG icons.

## Technologies

- HTML5 (semantic markup)
- CSS3 (CSS custom properties, Flexbox, glassmorphism, layered shadows, keyframe animations)
- Vanilla JavaScript (event delegation, `textContent` for safe rendering, Local Storage with `try/catch`)
- Browser Local Storage

## Folder Structure

```text
Interactive-To-Do-List/
  index.html
  css/
    style.css
  js/
    script.js
  README.md
```

## How to Run in Chrome

1. Download or clone the project folder to your computer.
2. Open the `Interactive-To-Do-List` folder.
3. Double-click `index.html` (or right-click it and choose **Open with > Google Chrome**).
4. Start adding, editing, completing, and deleting tasks — everything persists automatically in Chrome's Local Storage.

## Screenshots

_Add screenshots of the desktop, mobile, and empty-state views here._

```markdown
![Desktop View](screenshots/desktop.png)
![Mobile View](screenshots/mobile.png)
```

## Git Commands to Push to a New GitHub Repository

Replace `https://github.com/YOUR-USERNAME/YOUR-REPO-NAME.git` with your new repository URL:

```bash
cd Interactive-To-Do-List
git init
git add .
git commit -m "Initial commit: Interactive To-Do List app"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPO-NAME.git
git push -u origin main
```
