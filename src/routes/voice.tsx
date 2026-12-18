import { createFileRoute, Link, Navigate } from '@tanstack/react-router';
import { Suspense, useState } from 'react';
import { randomString } from './api/connection-details';
import { generateRoomId } from '#/utils/livekit-client-utils';

export const Route = createFileRoute('/voice')({
  component: RouteComponent,
  ssr: false,
});

function RouteComponent() {
  return (
    <>
      <main data-lk-theme="default">
        <div className="header">
          <h2>Testing...</h2>
        </div>
        <div>
          <p style={{ margin: 0 }}>Demo Project:</p>
          <Link
            className="bg-gray-300 w-40 h-20 mt-5"
            to="/rooms/$roomName"
            params={{ roomName: generateRoomId() }}
          >
            Start Meeting
          </Link>
          <div className="flex flex-col gap-4">
            <div className="flex flex-row gap-4"></div>
          </div>
        </div>
      </main>
      <footer>Hosted on...</footer>
    </>
  );
}
