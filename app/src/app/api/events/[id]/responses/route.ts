import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';

interface Context {
  params: { id: string };
}

export async function GET(req: NextRequest, context: Context) {
  try {
    const { id: eventId } = context.params;

    const stmt = db.prepare(`
      SELECT
        r.attendee_name,
        ed.date_value
      FROM responses r
      JOIN response_dates rd ON r.id = rd.response_id
      JOIN event_dates ed ON rd.event_date_id = ed.id
      WHERE r.event_id = ?
      ORDER BY r.attendee_name, ed.date_value
    `);

    const rows = stmt.all(eventId) as { attendee_name: string; date_value: string }[];

    // Group dates by attendee
    const responses = rows.reduce<Record<string, string[]>>((acc, row) => {
      if (!acc[row.attendee_name]) {
        acc[row.attendee_name] = [];
      }
      acc[row.attendee_name].push(row.date_value);
      return acc;
    }, {});

    return NextResponse.json(responses, { status: 200 });

  } catch (error) {
    console.error('Failed to fetch responses:', error);
    return NextResponse.json({ message: 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(req: NextRequest, context: Context) {
  try {
    const { id: eventId } = context.params;
    const { name, dates } = await req.json();
    const voterIp = req.headers.get('x-forwarded-for') ?? 'unknown';

    // --- Validation ---
    if (!name || typeof name !== 'string' || name.trim().length === 0) {
      return NextResponse.json({ message: 'Name is required.' }, { status: 400 });
    }
    if (!Array.isArray(dates) || dates.length === 0) {
      return NextResponse.json({ message: 'At least one date must be selected.' }, { status: 400 });
    }

    // --- Database Transaction ---
    const transaction = db.transaction((response) => {
      // --- IP-based duplicate vote check is temporarily disabled for testing ---
      // const existingResponseStmt = db.prepare('SELECT id FROM responses WHERE event_id = ? AND voter_ip = ?');
      // const existingResponse = existingResponseStmt.get(eventId, voterIp);
      // if (existingResponse) {
      //   throw new Error('DUPLICATE_VOTE');
      // }

      // 2. Insert the new response
      const insertResponseStmt = db.prepare('INSERT INTO responses (event_id, attendee_name, voter_ip) VALUES (?, ?, ?)');
      const { lastInsertRowid: responseId } = insertResponseStmt.run(eventId, name.trim(), voterIp);

      // 3. Link the response to the selected dates
      const getEventDateIdStmt = db.prepare('SELECT id FROM event_dates WHERE event_id = ? AND date_value = ?');
      const insertResponseDateStmt = db.prepare('INSERT INTO response_dates (response_id, event_date_id) VALUES (?, ?)');

      for (const date of dates) {
        const eventDate = getEventDateIdStmt.get(eventId, date) as { id: number } | undefined;
        if (eventDate) {
          insertResponseDateStmt.run(responseId, eventDate.id);
        } else {
          // If a date doesn't exist for this event, something is wrong. Rollback.
          throw new Error(`Invalid date provided: ${date}`);
        }
      }

      return { responseId };
    });

    // Execute the transaction
    const result = transaction({ name, dates });
    return NextResponse.json(result, { status: 201 });

  } catch (error: any) {
    if (error.message === 'DUPLICATE_VOTE') {
      return NextResponse.json({ message: 'You have already voted on this event.' }, { status: 409 });
    }
    console.error('Failed to submit response:', error);
    return NextResponse.json({ message: 'Internal Server Error' }, { status: 500 });
  }
}
