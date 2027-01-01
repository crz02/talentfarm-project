# QuickSlip • TalentFarm project

[Open QuickSlip](https://crz02.github.io/talentfarm-project/)

The Innovators built QuickSlip to help students track electronics repairs, compare estimates and record approvals.

## Personal repair desk

GitHub Pages serves index.html and quickslip.js. Create a repair, record a quote, approve or decline changes and track pickup and warranty claims. Records stay in the current browser and can be printed to PDF. Clearing site data deletes them. Avoid storing secrets or sensitive information. This version does not contact a repair shop.

## Server application

See [server setup](server/README.md) for local accounts, invitations, two-party approvals and SQLite persistence. Run with Node.js 24. The server uses loopback only and is separate from Pages.

## Development

Run python3 build.py after changes to the shared worker or browser.js. Run node server/test.js for server tests.
