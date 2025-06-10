"use client";

import { useState, useEffect, useMemo, useCallback } from 'react';
import { useParams } from 'next/navigation';
import { format } from 'date-fns';

// --- Types ---
interface EventData {
  id: string;
  name: string;
  dates: string[];
}

type Responses = Record<string, string[]>;

// --- Main Component ---
export default function ManageEventPage() {
  const params = useParams();
  const eventId = params.eventId as string;

  // --- State ---
  const [event, setEvent] = useState<EventData | null>(null);
  const [responses, setResponses] = useState<Responses>({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // --- Data Fetching ---
  const fetchData = useCallback(async () => {
    try {
      // Fetch event and responses in parallel
      const [eventRes, responsesRes] = await Promise.all([
        fetch(`/api/events/${eventId}`),
        fetch(`/api/events/${eventId}/responses`),
      ]);

      if (!eventRes.ok) throw new Error('Event not found');
      if (!responsesRes.ok) throw new Error('Could not load responses');

      const eventData = await eventRes.json();
      const responsesData = await responsesRes.json();

      setEvent(eventData);
      setResponses(responsesData);

    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred.');
    } finally {
      setIsLoading(false);
    }
  }, [eventId]);

  // --- Effects ---
  useEffect(() => {
    if (!eventId) return;
    fetchData(); // Initial fetch

    // Poll for new responses every 5 seconds
    const interval = setInterval(fetchData, 5000);
    return () => clearInterval(interval); // Cleanup on unmount
  }, [eventId, fetchData]);

  // --- Memoized Calculations ---
  const { voteCounts, maxVotes, bestDates } = useMemo(() => {
    const counts: Record<string, number> = {};
    Object.values(responses).forEach(dates => {
      dates.forEach(date => {
        counts[date] = (counts[date] || 0) + 1;
      });
    });

    const max = Math.max(0, ...Object.values(counts));
    const best = Object.keys(counts).filter(date => counts[date] === max);

    return { voteCounts: counts, maxVotes: max, bestDates: best };
  }, [responses]);

  const attendeeNames = Object.keys(responses);

  // --- Render Logic ---
  if (isLoading) return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  if (error) return <div className="min-h-screen flex items-center justify-center text-red-500">Error: {error}</div>;
  if (!event) return null;

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center p-4 sm:p-8">
      <div className="w-full max-w-2xl mx-auto">
        {/* Progress Indicator (unchanged) */}
        <div className="flex justify-between items-center mb-8">
          <div className="text-center text-gray-400"><div className="w-10 h-10 bg-gray-300 rounded-full flex items-center justify-center font-bold">1</div><p className="text-sm mt-1">Setup</p></div>
          <div className="flex-grow h-px bg-black mx-4"></div>
          <div className="text-center text-gray-400"><div className="w-10 h-10 bg-gray-300 rounded-full flex items-center justify-center font-bold">2</div><p className="text-sm mt-1">Share</p></div>
          <div className="flex-grow h-px bg-black mx-4"></div>
          <div className="text-center"><div className="w-10 h-10 bg-black text-white rounded-full flex items-center justify-center font-bold">3</div><p className="text-sm font-semibold mt-1">Manage</p></div>
        </div>

        <div className="bg-white p-8 rounded-lg shadow-md">
          <h1 className="text-3xl font-bold text-gray-800 mb-2 truncate">{event.name}</h1>
          <p className="text-gray-600 mb-6">Live results from your poll.</p>

          {/* Date Grid with Results */}
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-4 mb-8">
            {event.dates.map((dateStr) => {
              const date = new Date(dateStr);
              const votes = voteCounts[dateStr] || 0;
              const isBestDate = bestDates.includes(dateStr) && maxVotes > 0;
              return (
                <div key={dateStr} className={`relative p-3 rounded-lg text-center transition-all duration-300 ${isBestDate ? 'bg-green-500 text-white' : 'bg-gray-100'}`}>
                  <p className="font-semibold text-sm">{format(date, 'EEE')}</p>
                  <p className="font-bold text-xl">{format(date, 'd')}</p>
                  <p className="text-xs">{format(date, 'MMM')}</p>
                  <div className={`absolute -top-2 -right-2 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${isBestDate ? 'bg-white text-green-600' : 'bg-blue-500 text-white'}`}>
                    {votes}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Response Count and List */}
          <div>
            <h2 className="text-xl font-semibold mb-4">{attendeeNames.length} people have responded</h2>
            {attendeeNames.length > 0 ? (
              <ul className="space-y-2">
                {attendeeNames.map(name => (
                  <li key={name} className="bg-gray-50 p-3 rounded-md">{name}</li>
                ))}
              </ul>
            ) : (
              <div className="text-gray-500 italic">No responses yet.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
