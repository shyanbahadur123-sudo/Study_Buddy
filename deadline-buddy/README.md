# Deadline Buddy — Student Assignment and Deadline Management System

## 1. Project Introduction
**Deadline Buddy** is a clean, lightweight web application built for university students to organise coursework, track assignment deadlines, manage subjects, and monitor overall completion progress. It runs completely in the browser with no backend server, database setup, or external frameworks required.

## 2. Project Objectives
- Provide a simple, distraction-free interface for managing student assignments.
- Automatically classify deadlines (`Overdue`, `Due Today`, `Due Tomorrow`, `Upcoming`, `Later`, and `Completed`) using safe local date calculations.
- Store all user data reliably in the browser using `localStorage`.
- Support searching, filtering, sorting, and subject organisation.
- Allow users to back up and restore their data safely using JSON export and import.
- Keep the source code clean, readable, and easy to explain for a first-year Software Engineering coursework viva.

## 3. Technologies Used
- **HTML5**: Semantic page structure, accessible form labels, and modal dialog markup.
- **CSS3**: Custom properties (CSS variables), Flexbox, CSS Grid, and responsive media queries for desktop, tablet, and mobile screens.
- **Vanilla JavaScript (ES6 basics)**: Beginner-friendly functions, arrays, objects, DOM manipulation, event listeners, and safe date handling.
- **Browser LocalStorage**: Client-side persistence using `JSON.stringify()` and `JSON.parse()`.

## 4. Key Features
- **Dashboard Overview**: Live counts for Total, Pending, In Progress, Completed, and Overdue assignments, an overall completion percentage progress bar, Upcoming Deadlines list, and Recently Added list.
- **Assignment CRUD**: Add, view, edit, delete, and quickly update the status of assignments using a single validated modal form.
- **Automatic Deadline Classification**: Safely parses `YYYY-MM-DD` dates in local time, handles month/year boundaries and leap years, and ensures completed assignments never appear overdue.
- **Search, Filter & Sort**: Search across title, subject, and description; filter by status, priority, and subject; sort by earliest due date, latest due date, highest priority, alphabetical order, or recently created; and reset all filters in one click.
- **Subject Management**: Add custom subjects (or click optional suggestions), view assignment counts per subject, jump to filtered assignments, and prevent deleting subjects that are still in use.
- **JSON Backup & Restore**: Export data to a `.json` file, validate imported JSON files before replacing existing data, and clear all data with confirmation.
- **Responsive Design**: Collapsible mobile sidebar navigation and stacked card table layout on smaller screens.

## 5. How to Run the Application
No installation, build step, or server is required.

1. Download or unzip the `deadline-buddy` folder.
2. Open `deadline-buddy/index.html` directly in any modern web browser (Chrome, Firefox, Edge, or Safari).
3. Start by adding a subject on the **Subjects** page (or using the quick-add option inside the **Add Assignment** form) and creating your first assignment.

## 6. Project Structure
```text
deadline-buddy/
├── index.html          # Main HTML5 structure, views, and assignment modal
├── css/
│   └── style.css       # Design system, layout, components, and responsive rules
├── js/
│   └── app.js          # Application logic, LocalStorage, validation, and DOM updates
├── assets/
│   └── icons/
│       └── logo.svg    # Application logo icon
├── README.md           # Project documentation
└── VIVA.md             # University viva preparation questions and answers
```

## 7. Known Limitations
- **Browser-Specific Storage**: Data is stored in `localStorage` of the specific browser and device being used. Clearing browser site data removes saved assignments unless exported first.
- **No Multi-User Sync**: Because there is no backend server, data does not automatically sync across different devices. Users can use the **Export Data to JSON** and **Import Backup (JSON)** features in Settings to transfer data manually.
- **Single-User Design**: The application is designed for an individual student without login accounts or authentication.
