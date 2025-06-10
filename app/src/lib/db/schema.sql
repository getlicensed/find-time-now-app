-- Events table: Stores the core details of each event poll.
CREATE TABLE IF NOT EXISTS events (
  id TEXT PRIMARY KEY, -- A short, unique alphanumeric ID for the event URL
  name TEXT NOT NULL, -- The name of the event provided by the organizer
  organizer_ip TEXT, -- The IP address of the organizer for basic rate limiting/analytics
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, -- Timestamp of when the event was created
  is_active BOOLEAN DEFAULT 1 -- Flag to mark if the event is still active
);

-- Event dates table: Stores the specific dates proposed for an event.
CREATE TABLE IF NOT EXISTS event_dates (
  id INTEGER PRIMARY KEY AUTOINCREMENT, -- Unique identifier for each date entry
  event_id TEXT NOT NULL, -- Foreign key linking to the events table
  date_value TEXT NOT NULL, -- The proposed date in ISO 8601 format (e.g., 'YYYY-MM-DD')
  FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE
);

-- Responses table: Stores a single response instance from an attendee.
CREATE TABLE IF NOT EXISTS responses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  event_id TEXT NOT NULL,
  attendee_name TEXT NOT NULL,
  voter_ip TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE
  -- UNIQUE (event_id, voter_ip) -- Temporarily disabled for testing
);

-- Response dates join table: Links a response to the multiple dates the attendee selected.
CREATE TABLE IF NOT EXISTS response_dates (
  response_id INTEGER NOT NULL,
  event_date_id INTEGER NOT NULL,
  FOREIGN KEY (response_id) REFERENCES responses(id) ON DELETE CASCADE,
  FOREIGN KEY (event_date_id) REFERENCES event_dates(id) ON DELETE CASCADE,
  PRIMARY KEY (response_id, event_date_id)
);

