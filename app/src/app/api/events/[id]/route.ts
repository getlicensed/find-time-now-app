import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';

// Define the expected shape of the parameters for context
interface Context {
  params: { id: string };
}

export async function GET(req: NextRequest, context: Context) {
  try {
    const { id: eventId } = context.params;

    if (!eventId) {
      return NextResponse.json({ message: 'Event ID is required' }, { status: 400 });
    }

    // --- Database Queries ---
    // Fetch the main event details
    const eventStmt = db.prepare('SELECT id, name FROM events WHERE id = ?');
    const event = eventStmt.get(eventId) as { id: string; name: string } | undefined;

    if (!event) {
      return NextResponse.json({ message: 'Event not found' }, { status: 404 });
    }

    // Fetch all associated dates for the event
    const datesStmt = db.prepare('SELECT date_value FROM event_dates WHERE event_id = ? ORDER BY date_value ASC');
    const dates = datesStmt.all(eventId).map((row: any) => row.date_value);

    const response = {
      id: event.id,
      name: event.name,
      dates,
    };

    return NextResponse.json(response, { status: 200 });

  } catch (error) {
    console.error(`Failed to fetch event:`, error);
    return NextResponse.json({ message: 'Internal Server Error' }, { status: 500 });
  }
}
