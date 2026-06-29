# Blog Platform

A complete full-stack blog platform built with Node.js, Express.js, MySQL, HTML, CSS, and vanilla JavaScript. The app supports user registration/login, creating and editing blog posts, and posting comments.

## Features
- Authentication with JWT and bcrypt
- Blog listing and single-post reading
- Comment creation for each post
- Authenticated dashboard for post CRUD
- MySQL initialization and sample seed posts

## Setup
1. Start XAMPP MySQL and ensure it is running on port 3306.
2. Install dependencies:
   ```bash
   cd backend
   npm install
   ```
3. Start the server:
   ```bash
   npm start
   ```
4. Open the frontend entry point in a browser or visit http://localhost:5003.

## Notes
- The application uses the MySQL root account with a blank password by default.
- The database `blog_db` is created automatically on startup.
