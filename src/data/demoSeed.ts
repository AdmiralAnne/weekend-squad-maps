import balconyImg from '../assets/images/demo_balcony_reading_1798732674357.jpg';
import cafeImg from '../assets/images/demo_cafe_hangout_1798732674051.jpg';
import livingroomImg from '../assets/images/demo_livingroom_gaming_1798732675750.jpg';
import streetFoodImg from '../assets/images/demo_street_food_1798732674814.jpg';
import viewpointImg from '../assets/images/demo_viewpoint_sunset_1798732676614.jpg';
import type { JournalEntry, PublicProfile } from '../types';

export const DEMO_CURRENT_USER_ID = 'demo-user-marji';

export const DEMO_PROFILES: PublicProfile[] = [
  {
    id: 'demo-user-marji',
    display_name: 'Aarav',
    avatar_sprite: 'avatar_1',
    bio: 'Collecting quiet balconies, Irani chai stops, and weekend playlists.',
  },
  {
    id: 'demo-user-priya',
    display_name: 'Diya',
    avatar_sprite: 'avatar_2',
    bio: 'Always chasing good filter coffee, Osmania biscuits, and window seats.',
  },
  {
    id: 'demo-user-noah',
    display_name: 'Kabir',
    avatar_sprite: 'avatar_3',
    bio: 'Co-op boss fights, midnight tiffin stalls, and scenic shortcuts.',
  },
  {
    id: 'demo-user-tessa',
    display_name: 'Meera',
    avatar_sprite: 'avatar_8',
    bio: 'Sketchbooks, lakeside breezes, and disposable film rolls.',
  },
];

// Curated, public-safe sample memories around Hyderabad for portfolio visitors.
// Intentionally spans Hangout, Cafe, Food, Viewpoint, and At Home so "Trip" shows the empty state.
export const DEMO_ENTRIES: JournalEntry[] = [
  {
    id: 'demo-entry-1',
    user_id: 'demo-user-marji',
    place_name: 'Jubilee Hills Balcony Nook',
    title: 'Chapter four and spiced chai',
    story:
      'Stayed in all Sunday afternoon while the whole lane slowed down to a hush. Put a pot of cardamom chai on, pulled the striped blanket over my knees, and finally finished the novel I started three weeks ago.\n\nAround six the sky turned soft apricot over the rooftops and the string lights flickered on by themselves. Nobody texted about plans because everyone was recharging after a loud week — honestly one of the best weekends in a while.',
    lat: 17.4326,
    lng: 78.4071,
    entry_date: '2026-12-27',
    entry_time: '17:40',
    weather: 'Golden Hour',
    category: 'At Home',
    photo_urls: [balconyImg, livingroomImg],
    created_at: '2026-12-27T17:45:00Z',
  },
  {
    id: 'demo-entry-2',
    user_id: 'demo-user-priya',
    place_name: 'Roastery Courtyard, Banjara Hills',
    title: 'Two iced lattes and a shared croissant',
    story:
      'Managed to grab the shaded corner table right before the Saturday rush hit. Meera brought her old film camera and spent ten minutes catching the afternoon light bouncing off the courtyard leaves.\n\nWe split a warm croissant and mapped out three bakeries across the city to try next month. The matcha cookie disappeared before anyone took a proper second photo.',
    lat: 17.4156,
    lng: 78.4347,
    entry_date: '2026-12-26',
    entry_time: '11:15',
    weather: 'Sunny',
    category: 'Cafe',
    photo_urls: [cafeImg, balconyImg],
    created_at: '2026-12-26T11:30:00Z',
  },
  {
    id: 'demo-entry-3',
    user_id: 'demo-user-noah',
    place_name: 'Begumpet Living Room HQ',
    title: 'Rematch night on the rug',
    story:
      'Turned the living room lamp down low, popped a ridiculous bowl of salty popcorn, and broke the five-week losing streak on our favorite co-op game.\n\nHalfway through, we switched to a chaotic round of card games while vinyl records spun in the corner. Left three mugs on the wooden coffee table until morning and had zero regrets.',
    lat: 17.4447,
    lng: 78.4664,
    entry_date: '2026-12-20',
    entry_time: '21:10',
    weather: 'Cozy Indoor',
    category: 'At Home',
    photo_urls: [livingroomImg],
    created_at: '2026-12-20T21:40:00Z',
  },
  {
    id: 'demo-entry-4',
    user_id: 'demo-user-noah',
    place_name: 'Madhapur Night Tiffin Lane',
    title: 'Rainy evening noodles & dosas',
    story:
      'A surprise drizzle rolled in right as we parked, so we ducked under the tiny glowing awning at the corner food stall and ordered steaming bowls and crisp butter dosas.\n\nSitting elbow-to-elbow under warm lantern light watching umbrellas drift past made the wet street feel straight out of a cozy indie movie.',
    lat: 17.4483,
    lng: 78.3915,
    entry_date: '2026-12-19',
    entry_time: '19:35',
    weather: 'Rainy',
    category: 'Food',
    photo_urls: [streetFoodImg],
    created_at: '2026-12-19T20:00:00Z',
  },
  {
    id: 'demo-entry-5',
    user_id: 'demo-user-tessa',
    place_name: 'Necklace Road Overlook',
    title: 'Breezy sunset by Hussain Sagar',
    story:
      'Walked along the lakeside promenade just before dusk with a plaid cloth, sliced oranges, and two thermoses of mint tea.\n\nNo speaker, no hurry — just watching tiny lights flicker on along the opposite shore while I scribbled a crooked sketch of the water.',
    lat: 17.4239,
    lng: 78.4738,
    entry_date: '2026-12-13',
    entry_time: '16:25',
    weather: 'Breezy',
    category: 'Viewpoint',
    photo_urls: [viewpointImg, cafeImg],
    created_at: '2026-12-13T17:10:00Z',
  },
  {
    id: 'demo-entry-6',
    user_id: 'demo-user-priya',
    place_name: 'Himayatnagar Reading Corner',
    title: 'Postcards, playlists & evening chai',
    story:
      'Ducking into our favorite quiet hangout after browsing second-hand paperbacks down the street. We traded playlist recommendations, caught up on the week, and promised to start a sketchbook page for every Sunday this winter.',
    lat: 17.4021,
    lng: 78.4852,
    entry_date: '2026-12-06',
    entry_time: '18:10',
    weather: 'Cloudy',
    category: 'Hangout',
    photo_urls: [cafeImg, streetFoodImg],
    created_at: '2026-12-06T18:45:00Z',
  },
];
