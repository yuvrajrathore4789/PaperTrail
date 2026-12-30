CREATE TABLE "orders" (
    "reference" TEXT NOT NULL PRIMARY KEY,
    "customer_name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "service" TEXT NOT NULL,
    "received_on" TEXT NOT NULL,
    "stage" TEXT NOT NULL,
    "stage_since" TEXT NOT NULL,
    "needed_by" TEXT,
    "held_from" TEXT,
    "hold_reason" TEXT,
    "version" INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE "events" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "reference" TEXT NOT NULL,
    "from_stage" TEXT NOT NULL,
    "to_stage" TEXT NOT NULL,
    "reason" TEXT,
    "actor" TEXT NOT NULL,
    "business_date" TEXT NOT NULL,
    "created_at" TEXT NOT NULL,
    CONSTRAINT "events_reference_fkey" FOREIGN KEY ("reference") REFERENCES "orders" ("reference") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE INDEX "events_reference_idx" ON "events"("reference");