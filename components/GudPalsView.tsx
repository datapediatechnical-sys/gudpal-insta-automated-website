'use client';

import React, { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import Header, { MAIN_NAV_CATEGORIES } from '@/components/Header';
import HeroSection from '@/components/HeroSection';
import FilterBar from '@/components/FilterBar';
import ItemDetailModal from '@/components/ItemDetailModal';
import GlobalSearchModal from '@/components/GlobalSearchModal';
import AuthModal from '@/components/AuthModal';
import MobileNav from '@/components/MobileNav';
import Footer from '@/components/Footer';
import {
  CategoryType,
  LocationCity,
  ListingItem,
  CategoryFilters,
} from '@/types';
import DynamicEventSection from '@/components/DynamicEventSection';
import { MOCK_ITEMS, CATEGORY_DESCRIPTIONS } from '@/services/mockData';
import { getDynamicEvents } from '@/services/dynamicEvents';
import { Sparkles, Flame, Compass, MapPin, ArrowLeft } from 'lucide-react';

interface GudPalsViewProps {
  forcedCategory?: CategoryType;
}

export default function GudPalsView({ forcedCategory }: GudPalsViewProps) {
  const pathname = usePathname();
  const router = useRouter();

  // Determine active category based on path or forcedCategory prop
  const activeCategory: CategoryType = useMemo(() => {
    if (forcedCategory) return forcedCategory;

    if (pathname === '/meetups') return 'meetups';
    if (pathname === '/events') return 'events';
    if (pathname === '/tours') return 'travel';
    if (pathname === '/activities') return 'activities';
    if (pathname === '/health') return 'health';
    if (pathname === '/stores') return 'stores';

    return 'all';
  }, [pathname, forcedCategory]);

  const isHomePage = activeCategory === 'all';

  // Persistent City State
  const [selectedCity, setSelectedCity] =
    useState<LocationCity>('Mumbai');

  const [dynamicEvents, setDynamicEvents] =
    useState<ListingItem[]>([]);

  useEffect(() => {
    const savedCity =
      localStorage.getItem('gudpals_selected_city') as LocationCity | null;

    if (savedCity) {
      setSelectedCity(savedCity);
    }
  }, []);

  useEffect(() => {
    const storageKey = 'gudpals_admin_published_events';
    const loadDynamicEvents = async () => {
      const baseEvents = await getDynamicEvents();
      let adminEvents: ListingItem[] = [];
      try {
        const stored = JSON.parse(localStorage.getItem(storageKey) || '[]') as Array<Record<string, unknown>>;
        adminEvents = stored
          .filter((event) => event.adminStatus === 'Published')
          .map((event) => ({
            id: String(event.id),
            title: String(event.title || 'Untitled event'),
            description: String(event.description || ''),
            category: (['meetups', 'events', 'travel', 'activities', 'health', 'stores'].includes(String(event.category)) ? event.category : 'events') as ListingItem['category'],
            location: (['Mumbai', 'Delhi NCR', 'Bangalore', 'Kolkata'].includes(String(event.location)) ? event.location : 'Delhi NCR') as ListingItem['location'],
            area: String(event.area || event.location || ''), rating: 0, reviewCount: 0, price: 0, tags: [],
            image: String(event.image || ''), isDynamicEvent: true, eventDate: String(event.eventDate || ''),
            eventTime: String(event.eventTime || ''), sourceUrl: String(event.sourceUrl || ''),
            interestHook: String(event.interestHook || ''), organizer: { name: String(event.organizer || 'Gudpals'), avatar: '', verified: false },
          }));
      } catch (error) {
        console.error('Could not read locally published Gudpals events:', error);
      }
      setDynamicEvents([...baseEvents, ...adminEvents]);
    };
    const refresh = () => { void loadDynamicEvents(); };
    void loadDynamicEvents();
    window.addEventListener('storage', refresh);
    window.addEventListener('gudpals-published-events-updated', refresh);
    return () => {
      window.removeEventListener('storage', refresh);
      window.removeEventListener('gudpals-published-events-updated', refresh);
    };
  }, []);

  const handleSetSelectedCity = (city: LocationCity) => {
    setSelectedCity(city);
    localStorage.setItem('gudpals_selected_city', city);
  };

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] =
    useState<CategoryFilters>({});

  // Modals & Drawers
  const [selectedItem, setSelectedItem] =
    useState<ListingItem | null>(null);

  const [isSearchModalOpen, setIsSearchModalOpen] =
    useState(false);

  const [authModalState, setAuthModalState] = useState<{
    isOpen: boolean;
    mode: 'login' | 'signup';
  }>({
    isOpen: false,
    mode: 'login',
  });

  const [isMobileNavOpen, setIsMobileNavOpen] =
    useState(false);

  const [favorites, setFavorites] =
    useState<string[]>([]);

  // Category selection handler (routes to appropriate page)
  const handleSelectCategory = (cat: CategoryType) => {
    if (cat === 'all') {
      router.push('/');
      return;
    }

    const catConfig = MAIN_NAV_CATEGORIES.find(
      (c) => c.type === cat
    );

    if (catConfig) {
      router.push(catConfig.path);
    }
  };

  // Toggle favorite helper
  const handleToggleFavorite = (id: string) => {
    setFavorites((prev) =>
      prev.includes(id)
        ? prev.filter((favId) => favId !== id)
        : [...prev, id]
    );
  };

  // Reset filters
  const handleResetFilters = () => {
    setFilters({});
    setSearchQuery('');
  };

  // Helper for category page headers
  const getCategoryHeader = () => {
    switch (activeCategory) {
      case 'meetups':
        return {
          title: `Meetups & Socials in ${selectedCity}`,
          desc: CATEGORY_DESCRIPTIONS.meetups,
          badge: 'Meetups & Socials',
        };

      case 'events':
        return {
          title: `Events & Shows in ${selectedCity}`,
          desc: CATEGORY_DESCRIPTIONS.events,
          badge: 'Events & Shows',
        };

      case 'travel':
        return {
          title: `Tours & Escapes in ${selectedCity}`,
          desc: CATEGORY_DESCRIPTIONS.travel,
          badge: 'Tours & Escapes',
        };

      case 'activities':
        return {
          title: `Fun Activities in ${selectedCity}`,
          desc: CATEGORY_DESCRIPTIONS.activities,
          badge: 'Fun Activities',
        };

      case 'health':
        return {
          title: `Health & Wellness in ${selectedCity}`,
          desc: CATEGORY_DESCRIPTIONS.health,
          badge: 'Health & Wellness',
        };

      case 'stores':
        return {
          title: `Senior Stores & Essentials in ${selectedCity}`,
          desc: CATEGORY_DESCRIPTIONS.stores,
          badge: 'Stores',
        };

      default:
        return {
          title: `Experiences in ${selectedCity}`,
          desc: 'Curated senior experiences, outings, events, and essentials.',
          badge: 'Explore All',
        };
    }
  };

  const catHeader = getCategoryHeader();

  return (
    <div className="min-h-screen flex flex-col bg-[#FFF8E7] text-[#2B2B2B] dark:bg-[#12180F] dark:text-[#FFF8E7] selection:bg-[#2E7D32]">

      {/* STICKY HEADER */}
      <Header
        activeCategory={activeCategory}
        setActiveCategory={handleSelectCategory}
        selectedCity={selectedCity}
        setSelectedCity={handleSetSelectedCity}
        onOpenSearch={() => setIsSearchModalOpen(true)}
        onOpenAuth={(mode) =>
          setAuthModalState({
            isOpen: true,
            mode,
          })
        }
        onToggleMobileMenu={() => setIsMobileNavOpen(true)}
      />

      {/* MAIN CONTENT AREA */}
      <main className="flex-1 space-y-10 pb-12">

        {/* DYNAMIC PUBLISHED EVENTS */}
        {(() => {
          const visibleDynamicEvents = isHomePage
            ? dynamicEvents
            : dynamicEvents.filter(
              (event) => event.category === activeCategory
            );

          return (
            visibleDynamicEvents.length > 0 && (
              <section className="w-full">
                <DynamicEventSection
                  events={visibleDynamicEvents}
                  onSelect={setSelectedItem}
                />
              </section>
            )
          );
        })()}

        {/* DYNAMIC CATEGORY HERO SECTION */}
        <HeroSection
          category={activeCategory}
          selectedCity={selectedCity}
          onSearchQuery={(q) => setSearchQuery(q)}
          setActiveCategory={handleSelectCategory}
          onOpenSearch={() =>
            setIsSearchModalOpen(true)
          }
        />

        {/* STICKY FILTER BAR */}
        <FilterBar
          activeCategory={activeCategory}
          filters={filters}
          setFilters={setFilters}
          onResetFilters={handleResetFilters}
        />

      </main>

      {/* FOOTER */}
      <Footer />

      {/* INTERACTIVE MODALS & DRAWERS */}
      <ItemDetailModal
        item={selectedItem}
        onClose={() => setSelectedItem(null)}
      />

      <GlobalSearchModal
        isOpen={isSearchModalOpen}
        onClose={() => setIsSearchModalOpen(false)}
        onSelectItem={setSelectedItem}
      />

      <AuthModal
        isOpen={authModalState.isOpen}
        initialMode={authModalState.mode}
        onClose={() =>
          setAuthModalState({
            ...authModalState,
            isOpen: false,
          })
        }
      />

      <MobileNav
        isOpen={isMobileNavOpen}
        onClose={() => setIsMobileNavOpen(false)}
        activeCategory={activeCategory}
        setActiveCategory={handleSelectCategory}
        selectedCity={selectedCity}
        setSelectedCity={handleSetSelectedCity}
        onOpenAuth={(mode) =>
          setAuthModalState({
            isOpen: true,
            mode,
          })
        }
        onOpenSearch={() =>
          setIsSearchModalOpen(true)
        }
      />
    </div>
  );
}