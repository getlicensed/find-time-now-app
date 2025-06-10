"use client";

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';

// A simple copy-to-clipboard icon component
const CopyIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
    <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
  </svg>
);

export default function ShareEventPage() {
  const params = useParams();
  const eventId = params.eventId as string;
  const [shareUrl, setShareUrl] = useState('');
  const [isCopied, setIsCopied] = useState(false);

  // Construct the full URL once the component mounts and has access to `window.location`
  useEffect(() => {
    if (typeof window !== 'undefined') {
      setShareUrl(`${window.location.origin}/events/${eventId}`);
    }
  }, [eventId]);

  const handleCopy = () => {
    navigator.clipboard.writeText(shareUrl).then(() => {
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000); // Reset after 2 seconds
    });
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center p-4 sm:p-8">
      <div className="w-full max-w-2xl mx-auto">
        {/* Progress Indicator */}
        <div className="flex justify-between items-center mb-8">
          <div className="text-center text-gray-400">
            <div className="w-10 h-10 bg-gray-300 rounded-full flex items-center justify-center font-bold">1</div>
            <p className="text-sm mt-1">Setup</p>
          </div>
          <div className="flex-grow h-px bg-black mx-4"></div>
          <div className="text-center">
            <div className="w-10 h-10 bg-black text-white rounded-full flex items-center justify-center font-bold">2</div>
            <p className="text-sm font-semibold mt-1">Share</p>
          </div>
          <div className="flex-grow h-px bg-gray-300 mx-4"></div>
          <div className="text-center text-gray-400">
            <div className="w-10 h-10 bg-gray-300 rounded-full flex items-center justify-center font-bold">3</div>
            <p className="text-sm mt-1">Manage</p>
          </div>
        </div>

        <div className="bg-white p-8 rounded-lg shadow-md text-center">
          <h2 className="text-2xl font-bold text-gray-800 mb-4">Copy your share link</h2>
          <p className="text-gray-600 mb-6">Share this link with your attendees to let them vote.</p>

          {/* Share Link Input */}
          <div className="relative mb-6">
            <input
              type="text"
              value={shareUrl}
              readOnly
              className="w-full h-14 pl-4 pr-12 bg-gray-100 border border-gray-300 rounded-lg text-gray-700 truncate"
            />
            <button
              onClick={handleCopy}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-gray-500 hover:text-gray-800"
            >
              <CopyIcon />
            </button>
          </div>
          {isCopied && <p className="text-green-600 font-semibold mb-4">Copied!</p>}

          {/* Next Button */}
          <Link
            href={`/events/${eventId}/manage`}
            className="w-full inline-block text-center h-14 bg-black text-white font-bold rounded-lg leading-[56px] hover:bg-gray-800 transition-colors"
          >
            Next
          </Link>
        </div>
      </div>
    </div>
  );
}
