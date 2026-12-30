# PaperTrail order tracker

An order-tracking app for PaperTrail's operations team and customers. Built with Next.js, TypeScript, Prisma and SQLite.

**Live demo:** https://papertrail-ku0z.onrender.com (free hosting: the first load can take about a minute, and changes reset when it sleeps)

## Run it

Needs Node 22.12 or newer. After cloning:

```bash
npm install   # creates the database and loads the sample data
npm test
npm run dev   # http://localhost:3000
```

| Page | What it shows |
| --- | --- |
| `/` | Orders, with stage and late or at-risk filters |
| `/orders/PT-1002` | One order and its history |
| `/pick` | Which 10 to work on (Part 2) |
| `/status` | Customer status page (try `PT-1004`, `lucas.pereira@example.com`) |

"Today" is 11 January 2027, set in `lib/config.ts`.

## How it works

`app/api/.../route.ts` validates the request, `lib/orders.ts` saves the change and its history in one transaction, and `lib/rules.ts` decides which moves are allowed. The API takes an action (advance, hold, resume), not a target stage, so stages cannot be skipped. A version number stops two people moving the same order twice.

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
- An order received at a weekend starts counting on Monday (day 1).
- PT-1009 has no hold reason: it is loaded and marked. New holds need a reason.
- PT-1007 and PT-1008 look identical: both are kept and marked "Possible duplicate".
- Emails are trimmed and compared in lower case.
- History records only changes made in this app.
- Customers do not see hold reasons, staff names or history, and a passed due date is replaced with an apology.

## Part 2: which 10?

Delivered orders are left out. Each order's deadline is our due date or the customer's date, whichever is sooner. Orders due today or within 2 working days come first, because acting now can still save them. Three of the 10 places are kept for missed deadlines, oldest first, so late customers are not forgotten. She can change that number. Unused places go to other orders. Within a group, orders waiting on the issuing office go last.

**Where it picks badly:** it does not know how long stages take. An order with four stages left and due today may be impossible to save, yet still takes a place.

**What I'd ask her:** What does "working on" an order involve? How long does each stage take? Which orders can you not act on? Is a missed customer date worse than a missed target?

## New tools

Prisma, Next.js and TypeScript were all new to me. I learned them by building the app in stages with Claude, running each step and fixing the errors I hit. I know MERN, so what confused me was the folder structure and request flow: in Express I follow routes, middleware and controllers, but here the folder path is the route and some pages read the database directly.

## How I used AI

- **My part:** I directed the build. I chose Prisma over Claude's first choice, Drizzle, and pushed for a better ranking and a way to adjust it. I set up the project in stages, ran the tests and the app, fixed setup errors with Claude's help, and deployed it to Render.
- **Claude's part:** it helped in writing the code, tests and most of this README, and I proposed the design choices, including the rule that keeps places for late orders.
- **One thing it got wrong:** it said Prisma could not be tested in its workspace. That was mostly untrue.

## Unfinished and next

- No login, so the operations pages and API are open and typed names are not verified.
- No limit on repeated guesses on the customer page.
- Orders cannot be created or edited, and a wrong move cannot be undone.

**Next:** add a login, limit guesses on the customer page, and record what each open order is waiting for (customer, office or us) so the ranking can use it.

**Time spent:** about 6 hours.