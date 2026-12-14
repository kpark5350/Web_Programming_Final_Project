# Santa's Workshop

## Project Information

- Course: CSC 4370 – Web Programming
- Project: Project 3 Final
- Developer: Ki Hyun Park
- Team Name: UG-S03
- Academic Track: Undergraduate
- Project Type: Individual Project
- Selected Version: Santa's Workshop

## Overview

Santa's Workshop is a Christmas-themed sliding puzzle game. Players rearrange image tiles to complete a picture while tracking their moves and completion time.

The project is designed to provide an adaptive gameplay experience based on the player's previous completed games.

## Features

- Three Christmas-themed image puzzles
- 3×3, 4×4, and 5×5 puzzle boards
- Easy, Normal, Hard, and Adaptive difficulty
- Solvable puzzle generation
- Row-focused and column-focused shuffling
- Timer and move counter
- Shuffle and reset controls
- Limited magic hints and image previews
- Sound effects and completion celebrations
- Day and night display modes
- Responsive layout and keyboard controls
- Player registration and authentication
- Game history and performance analytics
- Experience points and achievements
- Server-based leaderboard
- Visit-only fallback when persistence is unavailable

## Technologies

HTML5, CSS3, JavaScript, PHP, MySQL, PDO, JSON, GitHub, and the Codd server.

## Architecture

HTML and CSS provide the user interface. JavaScript manages the puzzle state, move validation, difficulty calculation, and user interaction.

The frontend communicates with the PHP API using Fetch and JSON. PHP validates incoming requests and communicates with MySQL through PDO prepared statements.

The database stores player accounts, puzzle sessions, and completed game results.

## Adaptive Difficulty

The adaptive system analyzes the last three completed games using normalized move counts, completion times, and hint usage.

A performance ratio of 0.65 or lower recommends Hard difficulty. A ratio above 1.20 recommends Easy difficulty. Other results recommend Normal difficulty.

Abandoned and incomplete games are excluded.

## Security

Passwords are hashed before storage. PHP sessions identify authenticated users. The API validates request data, checks CSRF tokens, uses prepared statements, and verifies submitted puzzle moves.

## Database Configuration

The following environment variables are required:

- PUZZLE_DB_HOST
- PUZZLE_DB_PORT
- PUZZLE_DB_NAME
- PUZZLE_DB_USER
- PUZZLE_DB_PASS

Actual database credentials are not included in the repository.

## Deployment

1. Configure the assigned Codd MySQL database.
2. Execute the manually authored SQL schema using the MySQL CLI.
3. Configure the required environment variables for PHP.
4. Upload the application files to the assigned Codd project directory.
5. Open the application and verify the API connection.
6. Complete a puzzle and confirm that the result is saved.

## Known Limitations

- Server connectivity is required for persistent score storage.
- Guest results are kept in memory for the current visit only.
- Adaptive difficulty requires three completed games.
- Hint assistance follows a known solution path but does not guarantee the shortest possible solution.
- Random shuffle depth does not guarantee a specific optimal solution length.
- Client-side assistance usage is not independently verified by the server.
- Production deployment and testing must be verified on Codd.

## Contributions

This is an individual project. The project implementation, database setup, testing, documentation, and presentation contributions should be recorded accurately in the development journal, including any external assistance used.

## Project Links

Codd Application: https://codd.cs.gsu.edu/~kpark53/WP/PW/PW3/01_Source_Code/index.html

GitHub Repository: https://github.com/kpark5350/Web_Programming_Final_Project

Presentation Video: https://drive.google.com/file/d/1f4HbBDGGy3s1LOT9feTRADQGyMAZqw_A/view?usp=sharing
