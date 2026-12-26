"use client";

/** A date in the visitor's own time zone, which the server does not know. */
export default function LocalDate({ value }) {
  const date = new Date(value);
  return (
    <time dateTime={date.toISOString()} suppressHydrationWarning>
      {date.toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}
    </time>
  );
}
