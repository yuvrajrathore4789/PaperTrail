/** The app's "today". This is the one place to change it (or set APP_TODAY=YYYY-MM-DD). */
export const TODAY: string = process.env.APP_TODAY ?? "2027-01-11";

export const DATABASE_PATH: string = process.env.DATABASE_PATH ?? "data/papertrail.db";