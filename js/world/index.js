// All maps of the game. To add a new one: make a file like bay.js that returns the same kind
// of object, and add one block here. Everything else (menu, parties, records) picks it up.
import { bay } from './bay.js';
import { city } from './city.js';

// parks and races: the same ids and names as in the map file (the menu shows them before the map is loaded)
// hero: where you stand in the main menu, and where the camera is
export const MAPS = [
  { id: 'bay', name: 'Sundown Bay', sub: 'A town on a hill at sunset', make: bay, art: ['#f6b48c', '#8a7bb0'], music: 'bay',
    parks: { school: 'Schoolyard', plaza: 'Clocktower Plaza', tree: 'Treehouse Ramps', diy: 'Under the Bridge', ship: 'The Shipyard', beach: 'Beach Bowls', big: 'The Big One' }, races: { sunset: 'Sunset Bomb', forest: 'Forest Line', harbor: 'Harbor Run' } },
  { id: 'city', name: 'Midnight City', sub: 'Neon, rooftops and a dry river', make: city, art: ['#e8609c', '#2f2a66'], music: 'city',
    parks: { square: 'City Square', mall: 'Neon Mall', roofs: 'Rooftop Run', subway: 'Subway Tunnels', garage: 'Parking Garage', highway: 'Under the Highway', stadium: 'Stadium Vert', jump: 'The Bridge Jump' }, races: { river: 'River Run', garage: 'Garage Bomb', exit: 'Last Exit' } },
];
export const mapInfo = (id) => MAPS.find((m) => m.id === id) || MAPS[0];
