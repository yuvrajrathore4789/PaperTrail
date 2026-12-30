# PaperTrail order tracker

Next.js, TypeScript, Prisma and SQLite.

## Run it

Needs Node 22.12 or newer.

```bash
npm install   # creates the database and loads the sample data
npm test
npm run dev   # http://localhost:3000
```

Pages: `/` (orders), `/orders/PT-1002` (history), `/pick` (Part 2), `/status` (customer; try `PT-1004`, `lucas.pereira@example.com`).

"Today" is set in `lib/config.ts`. `npm run reset` restores the sample data.

## How it works

`app/api/.../route.ts` validates the request, `lib/orders.ts` saves the change and its history in one transaction, and `lib/rules.ts` decides which moves are allowed. The API takes an action (advance, hold, resume), not a target stage, so stages cannot be skipped. A version number stops two people moving the same order twice.

## Flow diagrams

### How a change is saved

```mermaid
flowchart TD
    A[Operations user clicks a button] --> B["POST /api/orders/:reference/actions"]
    B --> C{Request valid?}
    C -- no --> X[400 error]
    C -- yes --> D["changeOrder: start transaction"]
    D --> E{Order found, version current, move allowed?}
    E -- no --> Y[404, 409 or 422 error]
    E -- yes --> F[(Update order and add history row)]
    F --> G[Page refreshes]
```

### Order stages

```mermaid
stateDiagram-v2
    direction LR
    state "Documents checked" as Checked
    state "On hold" as Hold
    [*] --> Received
    Received --> Checked
    Checked --> Submitted
    Submitted --> Issued
    Issued --> Delivered
    Delivered --> [*]
    Received --> Hold
    Checked --> Hold
    Submitted --> Hold
    Issued --> Hold
    note right of Hold
        Needs a reason.
        Returns to the stage it left.
    end note
```

## Choices where things were unclear

- Holds do not pause the due date, because the customer is still waiting.
- Late and at risk use our due date. Only the priority list also uses `neededBy`.
- At risk means due today or within the next 2 working days.
- PT-1009 has no hold reason: it is loaded and marked. New holds need a reason.
- PT-1007 and PT-1008 look identical: both are kept and marked "Possible duplicate".
- Emails are trimmed and compared in lower case.
- History records only changes made in this app.
- Customers do not see hold reasons, staff names or history.

## Part 2: which 10?

Delivered orders are left out. Each order's deadline is our due date or the customer's date, whichever is sooner. Up to 7 places go to orders due today or within 2 working days, because they can still be saved. At least 3 go to missed deadlines, oldest first, so late customers are not forgotten. Spare places are filled from either group, then upcoming orders. Orders waiting on the issuing office go last in their group.

**Where it picks badly:** it does not know whether she can act. It assumes every submitted order needs nothing from us, but some may need chasing. An order with four stages left and due today may already be impossible.

**What I'd ask her:** What does "working on" an order involve? How long does each stage take? Which stages are outside your control? Is a missed customer date worse than a missed target?

## New tools

Prisma, Next.js and TypeScript were all new to me. I learned them by building the app in stages with Claude, running each step and fixing the errors I hit. I know MERN, so what confused me was the folder structure and request flow: in Express I follow routes, middleware and controllers, but here the folder path is the route and some pages read the database directly.

## How I used AI

Claude helped me in writing code, tests and most of this README, including the design choices. I created the files in stages, ran the app and tests.

## Unfinished and next

- No login, so the operations pages and API are open and names are not verified.
- No limit on repeated guesses on the customer page.
- Orders cannot be created or edited, and a wrong move cannot be undone.
- No tests for the pages.

Time spent: about 5 hours.