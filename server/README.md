# QuickSlip • Mac repair desk

Extract the entire folder. Double-click Start-QuickSlip.command. Leave the Terminal window open while using QuickSlip. The launcher looks for Node.js with built-in SQLite, including the Codex runtime. If needed install Node.js 24 LTS from https://nodejs.org. No npm install is needed.

If the launcher has lost its execute permission, open Terminal in this folder and run `bash Start-QuickSlip.command`. Visit http://127.0.0.1:4178 on this Mac. Control+C stops the server.

Create a local account with a username and password of at least 10 characters. There is no password reset. Start a personal repair for your own records. To share on this Mac, create a customer or technician repair. Use a separate browser profile or a private window for the second account. Enter the one-time invite under Join with code. Only give the code to the intended person. Each account can open its repairs after signing in again. Refresh the repair page to see changes. Sharing between different devices requires hosting.

Search your saved jobs by device model, part, work description or name. Enter any part name when creating a repair. Suggestions are categories only. No external inventory or compatibility service is connected. The technician enters prices in whole rupees. Confirm that costs and terms match the shop's actual offer. Payments are handled separately. Use Print to save a copy of a repair.

Records and local account data live in ~/Library/Application Support/QuickSlip/repairs.sqlite. Back up this file with the server stopped. Protect it as private data. The local database is not separately encrypted. Do not enter device passwords, payment data or sensitive notes.

Developers can run node test.js for isolated integration tests. server.js uses a loopback-only listener. The separate hosted worker entry point uses platform identity and D1. Do not expose the local server to the internet.
