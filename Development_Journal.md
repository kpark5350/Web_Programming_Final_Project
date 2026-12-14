# Development Journal

## Project Information

- Project: Santa's Workshop
- Student: Ki Hyun Park
- Team: UG-S03
- Course: CSC 4370
- Project Type: Individual Project

## Stage 1 - Project Planning

I selected Santa's Workshop as my Project 3 topic.

My goal was to create a Christmas-themed sliding puzzle that tracks player performance and adjusts the difficulty.

I planned the main features, technologies, and project structure.

## Stage 2 - Website Design

The website layout was created using HTML and CSS.

The design uses Christmas colors, simple navigation, game settings, and a responsive layout.

Three SVG images were added for the puzzle themes.

## Stage 3 - Puzzle Development

JavaScript was used to implement the sliding puzzle logic.

The main features included valid tile movements, solvable shuffling, different board sizes, a timer, and a move counter.

Reset, hints, previews, sound effects, and night mode were also included.

## Stage 4 - Adaptive Difficulty

The adaptive difficulty system was implemented using the last three completed games.

The recommendation is based on moves, completion time, and hint usage.

Game history, analytics, XP, and achievements were also added.

## Stage 5 - Backend Development

PHP was used to create the API for registration, login, game sessions, history, and leaderboard requests.

The database design contains two related tables for users and games.

Prepared statements and password hashing were included for security.

## Stage 6 - Codd Deployment

Date: December 13, 2026

I organized the project files and uploaded the application to the Codd server using FileZilla.

I also uploaded the project to GitHub.

The website was successfully opened through its Codd URL.

## Stage 7 - Database Setup

Date: December 13, 2026

I connected to the Codd server using SSH.

At first, MySQL returned an Access Denied error.

After checking the professor's announcement, I found the correct database login information and connected successfully.

I executed schema.sql using the MariaDB command line.

The database table creation commands completed successfully.

## Stage 8 - Database Debugging

Date: December 13, 2026

The initial PHP database connection failed because of an authentication error.

I recreated the private database configuration file using the correct credentials.

The PHP command-line connection test was successful.

However, the website returned an Unexpected end of JSON input error.

I checked the PHP syntax, API responses, and file permissions.

The diagnostic test showed that the web server could not read the database configuration file.

An ACL permission test confirmed the cause of the problem.

The configuration became readable after adjusting the access permissions. The final configuration must follow the approved Codd security requirements.

## Stage 9 - Testing

I prepared test procedures for gameplay, authentication, adaptive difficulty, database storage, and responsive design.

Test screenshots and actual results are recorded in the test evidence folder.

The remaining tests are completed and documented before final submission.

## Stage 10 - Final Documentation and Presentation

The final tasks include updating the README, organizing test evidence, preparing presentation slides, recording the demonstration, and submitting the required URLs.

## Development Tools and Assistance

I used VS Code, GitHub, FileZilla, SSH, PHP, and the MySQL command line.

AI assistance was used for code examples, implementation support, debugging, and documentation drafts.

## Reflection

This project helped me understand how frontend and backend technologies work together.

The most challenging part was connecting PHP to the MySQL database on Codd.

Debugging the connection helped me understand database authentication, server permissions, and API communication.

The project also gave me experience with puzzle logic, adaptive difficulty, and web application deployment.