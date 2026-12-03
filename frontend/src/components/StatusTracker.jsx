import React from 'react';

const STEPS = [
  { key: 'submitted', label: 'Submitted' },
  { key: 'assigned', label: 'Expert assigned' },
  { key: 'in_progress', label: 'In progress' },
  { key: 'completed', label: 'Completed' },
];

// admin_status: pending | assigned | in_progress | completed
function currentIndex(adminStatus) {
  if (adminStatus === 'completed') return 3;
  if (adminStatus === 'in_progress') return 2;
  if (adminStatus === 'assigned') return 1;
  return 0;
}

export default function StatusTracker({ adminStatus }) {
  const current = currentIndex(adminStatus);

  return (
    <ol className="flex flex-wrap gap-2 sm:gap-0 sm:flex-nowrap items-center text-xs sm:text-sm">
      {STEPS.map((step, i) => (
        <li key={step.key} className="flex items-center flex-1 min-w-[45%] sm:min-w-0">
          <span
            className={`w-6 h-6 shrink-0 rounded-full flex items-center justify-center font-bold ${
              i <= current ? 'bg-cyan-500 text-black' : 'bg-gray-700 text-gray-400'
            }`}
          >
            {i < current ? '✓' : i + 1}
          </span>
          <span className={`ml-2 ${i <= current ? 'text-cyan-400' : 'text-gray-500'}`}>
            {step.label}
          </span>
          {i < STEPS.length - 1 && (
            <span
              className={`hidden sm:block flex-1 h-px mx-2 ${
                i < current ? 'bg-cyan-500' : 'bg-gray-700'
              }`}
            />
          )}
        </li>
      ))}
    </ol>
  );
}
