import React from 'react';
import CreateLink from '../components/SharedTime/CreateLink';

export default function ShareTimePage() {
  return (
    <main className="flex-1 p-margin-mobile md:p-margin-desktop z-10 relative flex flex-col items-center">
      <div className="w-full max-w-5xl space-y-xxl">
        <div className="text-center space-y-sm">
          <h2 className="font-headline-lg-mobile text-headline-lg-mobile md:font-headline-lg md:text-headline-lg text-on-background tracking-tight">Share Time</h2>
          <p className="font-label-mono text-label-mono text-on-surface-variant uppercase opacity-60">Create a shareable link that auto-converts to the viewer's timezone</p>
        </div>
        <CreateLink />
      </div>
    </main>
  );
}
