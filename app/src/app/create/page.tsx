"use client";

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { format, addDays, startOfDay } from 'date-fns';

// Helper to generate the next 30 days for the calendar grid
const getNext30Days = () => {
  const today = startOfDay(new Date());
  return Array.from({ length: 30 }, (_, i) => addDays(today, i));
};

export default function CreateEventPage() {
  const router = useRouter();
  const [eventName, setEventName] = useState('');
  const [selectedDates, setSelectedDates] = useState<Date[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const calendarDays = getNext30Days();

  const handleDateClick = (date: Date) => {
    setSelectedDates((prev) => {
      const dateString = date.toISOString();
      if (prev.some(d => d.toISOString() === dateString)) {
        return prev.filter(d => d.toISOString() !== dateString);
      }
      return [...prev, date];
    });
  };

  const handleNext7DaysClick = () => {
    const today = startOfDay(new Date());
    const next7Days = Array.from({ length: 7 }, (_, i) => addDays(today, i));
    setSelectedDates(next7Days);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventName.trim()) {
      setError('Event name is required.');
      return;
    }
    if (selectedDates.length === 0) {
      setError('Please select at least one date.');
      return;
    }
    setError(null);
    setIsLoading(true);

    try {
      const response = await fetch('/api/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: eventName,
          // Format dates to YYYY-MM-DD for the database
          dates: selectedDates.map(d => format(d, 'yyyy-MM-dd')),
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to create event. Please try again.');
      }

      const { eventId } = await response.json();
      router.push(`/events/${eventId}/share`);

    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred');
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center p-4 sm:p-8">
      <div className="w-full max-w-2xl mx-auto">
        {/* Progress Indicator */}
        <div className="flex justify-between items-center mb-8">
          <div className="text-center">
            <div className="w-10 h-10 bg-black text-white rounded-full flex items-center justify-center font-bold">1</div>
            <p className="text-sm font-semibold mt-1">Setup</p>
          </div>
          <div className="flex-grow h-px bg-gray-300 mx-4"></div>
          <div className="text-center text-gray-400">
            <div className="w-10 h-10 bg-gray-300 rounded-full flex items-center justify-center font-bold">2</div>
            <p className="text-sm mt-1">Share</p>
          </div>
          <div className="flex-grow h-px bg-gray-300 mx-4"></div>
          <div className="text-center text-gray-400">
            <div className="w-10 h-10 bg-gray-300 rounded-full flex items-center justify-center font-bold">3</div>
            <p className="text-sm mt-1">Manage</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="bg-white p-8 rounded-lg shadow-md">
          {/* Event Name Input */}
          <div className="mb-6">
            <label htmlFor="eventName" className="block text-lg font-medium text-gray-700 mb-2">Name your event</label>
            <input
              type="text"
              id="eventName"
              value={eventName}
              onChange={(e) => setEventName(e.target.value)}
              className="w-full h-[52px] px-4 border border-gray-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
              placeholder="e.g., Team Lunch"
              maxLength={255}
              required
            />
          </div>

          {/* Date Selection */}
          <div className="mb-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-medium text-gray-700">Set dates</h3>
              <button type="button" onClick={handleNext7DaysClick} className="bg-sky-100 text-sky-700 font-semibold px-4 py-2 rounded-lg hover:bg-sky-200">
                Next 7 days
              </button>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
              {calendarDays.map((day) => {
                const isSelected = selectedDates.some(d => d.toISOString() === day.toISOString());
                return (
                  <button
                    type="button"
                    key={day.toISOString()}
                    onClick={() => handleDateClick(day)}
                    className={`p-3 rounded-lg text-center transition-colors ${isSelected ? 'bg-blue-600 text-white' : 'bg-gray-100 hover:bg-gray-200'}`}>
                    <p className="font-semibold text-sm">{format(day, 'EEE')}</p>
                    <p className="font-bold text-xl">{format(day, 'd')}</p>
                    <p className="text-xs">{format(day, 'MMM')}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {error && <p className="text-red-500 text-center mb-4">{error}</p>}

          {/* Next Button */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full h-14 bg-black text-white font-bold rounded-lg hover:bg-gray-800 disabled:bg-gray-400 transition-colors">
            {isLoading ? 'Creating...' : 'Next'}
          </button>
        </form>
      </div>
    </div>
  );
}
