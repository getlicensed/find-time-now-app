import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { customAlphabet } from 'nanoid';

// Generate a unique, URL-friendly event ID (e.g., 'BCAABDMASH2')
const nanoid = customAlphabet('0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ', 12);

export async function POST(req: NextRequest) {
  try {
    const { name, dates } = await req.json();

    // --- Validation ---
    if (!name || typeof name !== 'string' || name.length > 255) {
      return NextResponse.json({ message: 'Invalid event name' }, { status: 400 });
    }
    if (!Array.isArray(dates) || dates.length === 0) {
      return NextResponse.json({ message: 'At least one date must be selected' }, { status: 400 });
    }

    // Generate a unique ID for the event
    const eventId = nanoid();
    const organizerIp = req.headers.get('x-forwarded-for') ?? 'unknown';

    // --- Database Transaction ---
    // Use a transaction to ensure all or nothing is written to the DB
    const transaction = db.transaction((eventData, dateValues) => {
      // Insert the main event record
      const eventStmt = db.prepare(
        'INSERT INTO events (id, name, organizer_ip) VALUES (?, ?, ?)'
      );
      eventStmt.run(eventData.id, eventData.name, eventData.organizerIp);

      // Insert each selected date associated with the event
      const dateStmt = db.prepare(
        'INSERT INTO event_dates (event_id, date_value) VALUES (?, ?)'
      );
      for (const date of dateValues) {
        dateStmt.run(eventData.id, date);
      }
      
      return { eventId: eventData.id };
    });

    const result = transaction({ id: eventId, name, organizerIp }, dates);

    return NextResponse.json(result, { status: 201 });

  } catch (error) {
    console.error('Failed to create event:', error);
    return NextResponse.json({ message: 'Internal Server Error' }, { status: 500 });
  }
}
