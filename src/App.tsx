import { useEffect, useRef, useState } from 'react';
import DestinationList from './components/DestinationList';
import Header from './components/Header';
import TripPanel from './components/TripPanel';
import { DESTINATIONS, findDestination } from './data/destinations';
import { loadTrip, saveTrip } from './lib/storage';
import { addStop, moveStop, removeStop, type Direction, type Trip } from './lib/trip';

const KNOWN_IDS = DESTINATIONS.map((destination) => destination.id);

function nameOf(id: string): string {
  return findDestination(id)?.name ?? id;
}

export default function App() {
  const [trip, setTrip] = useState<Trip>(() => loadTrip(KNOWN_IDS));
  const [status, setStatus] = useState('');
  const statusTimer = useRef<number | undefined>(undefined);

  /** Shows a status message now, cancelling any delayed one. */
  const announce = (message: string) => {
    window.clearTimeout(statusTimer.current);
    setStatus(message);
  };

  useEffect(() => {
    saveTrip(trip);
  }, [trip]);

  const handleAdd = (id: string) => {
    if (trip.includes(id)) return;
    setTrip(addStop(trip, id));
    announce(`Added ${nameOf(id)} to My Trip.`);
  };

  const handleRemove = (id: string) => {
    setTrip(removeStop(trip, id));
    announce(`Removed ${nameOf(id)} from My Trip.`);
  };

  const handleMove = (id: string, direction: Direction) => {
    const next = moveStop(trip, id, direction);
    if (next === trip) return;
    setTrip(next);
    announce(`Moved ${nameOf(id)} to stop ${next.indexOf(id) + 1} of ${next.length}.`);
  };

  const handleReset = () => {
    setTrip([]);
    announce('Trip reset. All stops removed.');
  };

  const handleCopyPostcard = async (text: string) => {
    // A live region only announces changes, so empty it first: a second copy is then announced again.
    announce('');
    let message = 'Postcard copied.';
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      message = "Couldn't copy. Select the text and copy it yourself.";
    }
    window.clearTimeout(statusTimer.current);
    statusTimer.current = window.setTimeout(() => setStatus(message), 100);
  };

  return (
    <>
      <a className="skip-link" href="#trip-heading">
        Skip to My Trip
      </a>
      <Header />
      <main className="layout">
        <DestinationList destinations={DESTINATIONS} trip={trip} onAdd={handleAdd} />
        <TripPanel
          trip={trip}
          status={status}
          onRemove={handleRemove}
          onMove={handleMove}
          onReset={handleReset}
          onCopyPostcard={handleCopyPostcard}
        />
      </main>
      <footer className="site-footer">
        <p>Island Hopper is a practice app. Your trip is saved only in this browser.</p>
      </footer>
    </>
  );
}
