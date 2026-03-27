# Smart Hostel Management System

A modern full-stack web application designed for hostel administrators and students to manage room allocation, fee tracking, and automated notifications effortlessly.

## Features
- **Admin Dashboard**: Manage rooms, register students, track fees, and broadcast announcements.
- **Student Dashboard**: View allocated room details, track pending fees, and manage personal profile.
- **Automated Fee Generation**: Dynamically calculates and tracks monthly billing based on room pricing.
- **Real-Time Dashboards**: Interactive UI with instant metrics, comprehensive notification logs, and full database synchronization.

## Tech Stack
- Frontend: HTML5, CSS3, JavaScript (ES6+)
- Backend: Node.js, Express.js
- Database: MySQL
- Authentication: bcrypt, express-session

## Setup Instructions
1. Clone this repository.
2. Initialize the MySQL database and run the `db/schema.sql`.
3. Create a `.env` file with `DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, and `SESSION_SECRET`.
4. Run `npm install` to install dependencies.
5. Start the server with `node server.js`.
