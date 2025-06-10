"use client";

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { format } from 'date-fns';

interface EventData {
  id: string;
  name: string;
  dates: string[];
}

export default function VotePage() {
  const params = useParams();
  const router = useRouter();
  const eventId = params.eventId as string;

  const [event, setEvent] = useState<EventData | null>(null);
  const [attendeeName, setAttendeeName] = useState('');
  const [selectedDates, setSelectedDates] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!eventId) return;
    const fetchEvent = async () => {
      try {
        const response = await fetch(`/api/events/${eventId}`);
        if (!response.ok) throw new Error('Event not found');
        const data = await response.json();
        setEvent(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load event.');
      } finally {
        setIsLoading(false);
      }
    };
    fetchEvent();
  }, [eventId]);

  const handleDateClick = (date: string) => {
    setSelectedDates((prev) =>
      prev.includes(date) ? prev.filter((d) => d !== date) : [...prev, date]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!attendeeName.trim()) {
      setError('Please enter your name.');
      return;
    }
    if (selectedDates.length === 0) {
      setError('Please select at least one date.');
      return;
    }
    setError(null);
    setIsSubmitting(true);

    try {
      const response = await fetch(`/api/events/${eventId}/responses`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: attendeeName, dates: selectedDates }),
      });

      if (!response.ok) {
        const { message } = await response.json();
        throw new Error(message || 'Failed to submit your vote.');
      }

      // Redirect to the results page after successful vote
      router.push(`/events/${eventId}/manage`);

    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred.');
      setIsSubmitting(false);
    }
  };

  if (isLoading) return <div className="min-h-screen flex items-center justify-center">Loading event...</div>;
  if (error && !event) return <div className="min-h-screen flex items-center justify-center text-red-500">Error: {error}</div>;
  if (!event) return null;

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center p-4 sm:p-8">
      <div className="w-full max-w-2xl mx-auto">
        <div className="bg-white p-8 rounded-lg shadow-md">
          <h1 className="text-3xl font-bold text-gray-800 mb-2 truncate">{event.name}</h1>
          <p className="text-gray-600 mb-6">Select the dates you're available.</p>

          <form onSubmit={handleSubmit}>
            <div className="mb-6">
              <label htmlFor="attendeeName" className="block text-lg font-medium text-gray-700 mb-2">Your Name</label>
              <input
                type="text"
                id="attendeeName"
                value={attendeeName}
                onChange={(e) => setAttendeeName(e.target.value)}
                className="w-full h-[52px] px-4 border border-gray-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
                placeholder="e.g., Jane Doe"
                maxLength={255}
                required
              />
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-4 gap-4 mb-6">
              {event.dates.map((dateStr) => {
                const isSelected = selectedDates.includes(dateStr);
                const date = new Date(dateStr);
                return (
                  <button
                    type="button"
                    key={dateStr}
                    onClick={() => handleDateClick(dateStr)}
                    className={`p-3 rounded-lg text-center transition-colors ${isSelected ? 'bg-blue-600 text-white' : 'bg-gray-100 hover:bg-gray-200'}`}>
                    <p className="font-semibold text-sm">{format(date, 'EEE')}</p>
                    <p className="font-bold text-xl">{format(date, 'd')}</p>
                    <p className="text-xs">{format(date, 'MMM')}</p>
                  </button>
                );
              })}
            </div>

            {error && <p className="text-red-500 text-center mb-4">{error}</p>}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-14 bg-black text-white font-bold rounded-lg hover:bg-gray-800 disabled:bg-gray-400 transition-colors">
              {isSubmitting ? 'Submitting...' : 'Submit Availability'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
