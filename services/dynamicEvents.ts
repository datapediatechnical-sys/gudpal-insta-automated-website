import { ListingItem, CategoryType, LocationCity } from '@/types';

const categoryMap: Record<string, Exclude<CategoryType, 'all'>> = {
  'Meetups & Socials': 'meetups',
  'Events & Shows': 'events',
  'Tours & Escapes': 'travel',
  'Fun Activities': 'activities',
  'Health & Wellness': 'health',
  Stores: 'stores',
};

function mapLocation(city: string): LocationCity {
  const normalized = city.trim().toLowerCase();

  if (normalized === 'mumbai') return 'Mumbai';
  if (normalized === 'bangalore' || normalized === 'bengaluru') {
    return 'Bangalore';
  }
  if (normalized === 'kolkata') return 'Kolkata';

  return 'Delhi NCR';
}

export async function getDynamicEvents(): Promise<ListingItem[]> {
  try {
    const response = await fetch('/api/events/public', {
      cache: 'no-store',
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch published events: ${response.status}`);
    }

    const data = await response.json();

    if (!Array.isArray(data.events)) return [];

    return data.events.map(
      (event: {
        id: number | string;
        title: string;
        city: string;
        event_date: string | null;
        category: string;
        price: string | null;
        description: string | null;
        source_url: string | null;
        image_url: string | null;
      }) => ({
        id: `admin-${event.id}`,
        title: event.title,
        description: event.description ?? '',
        category: categoryMap[event.category] ?? 'events',
        location: mapLocation(event.city),
        area: event.city,
        eventDate: event.event_date
        ? new Date(event.event_date).toLocaleDateString('en-CA', {
            timeZone: 'Asia/Kolkata',
          })
        : '',
        eventTime: '',
        sourceUrl: event.source_url ?? '',
        image: event.image_url ?? '',
        interestHook: event.description ?? `${event.title} in ${event.city}.`,
        isDynamicEvent: true,
        organizer: {
          name: 'Gudpals',
          avatar: '',
          verified: false,
        },
        rating: 0,
        reviewCount: 0,
        price: 0,
        isFree: !event.price || event.price.toLowerCase() === 'free',
        tags: [],
      })
    ) as ListingItem[];
  } catch (error) {
    console.error('Failed to load published events:', error);
    return [];
  }
}
