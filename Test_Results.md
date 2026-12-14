# Santa's Workshop Test Results

T01 - Valid Move
Expected: Adjacent tile moves into the empty space.
Result: Pass

T02 - Invalid Move
Expected: Non-adjacent tile cannot move.
Result: Pass

T03 - Solvable Shuffle
Expected: Shuffled board is valid and solvable.
Result: Pass

T04 - Reset
Expected: Original shuffled arrangement is restored.
Result: Pass

T05 - Timer
Expected: Timer stops when the puzzle is completed.
Result: Pass

T06 - Move Counter
Expected: Only valid moves increase the counter.
Result: Pass

T07 - Three Themes
Expected: All three images display correctly.
Result: Pass

T08 - Board Sizes
Expected: 3×3, 4×4, and 5×5 work correctly.
Result: Pass

T09 - Magic Hint
Expected: A legal tile is highlighted; maximum three hints.
Result: Pass

T10 - Preview
Expected: Image appears for three seconds; maximum two previews.
Result: Pass

T11 - Completion
Expected: Solved board triggers celebration.
Result: Pass

T12 - Adaptive Difficulty
Expected: Last three completed games affect difficulty.
Result: Pass

T13 - Abandoned Game
Expected: Incomplete games do not affect analytics.
Result: Pass

T14 - Registration
Expected: Valid account can be registered.
Result: Pass

T15 - Login Validation
Expected: Incorrect password is rejected.
Result: Pass

T16 - Database Save
Expected: Completed game is stored in MySQL.
Result: Pass

T17 - Persistent History
Expected: Completed games remain after signing in again.
Result: Pass

T18 - Leaderboard
Expected: Results load for the selected size and difficulty.
Result: Pending

T19 - Server Failure
Expected: Puzzle remains playable without database access.
Result: Pass

T20 - Visit Only
Expected: Unsaved results disappear after page refresh.
Result: Pass

T21 - Responsive Layout
Expected: Website works on mobile screens.
Result: Pass

T22 - Night Mode
Expected: Text and controls remain readable.
Result: Pass

T23 - Keyboard
Expected: Arrow keys and Tab/Enter work correctly.
Result: Pass

T24 - Reduced Motion
Expected: Animations are disabled with reduced motion enabled.
Result: Pass

T25 - API Validation
Expected: Invalid boards and illegal move histories are rejected.
Result: Pass
