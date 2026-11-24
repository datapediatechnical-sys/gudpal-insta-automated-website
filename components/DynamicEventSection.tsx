'use client';

import { useEffect, useState } from 'react';
import { ListingItem } from '@/types';
import EventCountdown from '@/components/EventCountdown';
import { ChevronLeft, ChevronRight, CalendarDays, MapPin } from 'lucide-react';

interface DynamicEventSectionProps {
  events: ListingItem[];
  onSelect: (event: ListingItem) => void;
}

type EventLayout = 'A' | 'B' | 'C' | 'D';

const LAYOUTS: EventLayout[] = ['A', 'B', 'C', 'D'];

function getMonthKey(date: Date) {
  return `${date.getFullYear()}-${date.getMonth()}`;
}

function getMonthLabel(date: Date) {
  return date.toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  });
}

function getEventLayout(event: ListingItem, index: number): EventLayout {
  const layout = event.eventLayout;
  return layout === 'A' || layout === 'B' || layout === 'C' || layout === 'D'
    ? layout
    : LAYOUTS[index % LAYOUTS.length];
}

export default function DynamicEventSection({
  events,
  onSelect,
}: DynamicEventSectionProps) {
  const [today, setToday] = useState(() => new Date());
  const [featuredIndex, setFeaturedIndex] = useState(0);
  const [nextMonthIndex, setNextMonthIndex] = useState(0);

  // Refresh the date at midnight so month grouping updates automatically.
  useEffect(() => {
    const updateDate = () => setToday(new Date());

    const now = new Date();
    const nextMidnight = new Date(now);
    nextMidnight.setHours(24, 0, 0, 100);

    const timeout = window.setTimeout(() => {
      updateDate();
    }, nextMidnight.getTime() - now.getTime());

    return () => window.clearTimeout(timeout);
  }, [today]);

  const cutoffDate = new Date(today);
  cutoffDate.setDate(cutoffDate.getDate() - 1);
  cutoffDate.setHours(0, 0, 0, 0);

  const activeEvents = events.filter((event) => {
    if (!event.eventDate) return true;

    const eventDate = new Date(`${event.eventDate}T00:00:00`);

    return (
      Number.isNaN(eventDate.getTime()) ||
      eventDate >= cutoffDate
    );
  });

  const monthStarts = Array.from({ length: 7 }, (_, index) => {
  return new Date(
    today.getFullYear(),
    today.getMonth() + index,
    1
  );
});

const nextMonthStart = monthStarts[1];

const monthEvents = monthStarts.map((monthStart, index) => {
  const nextMonthStart = monthStarts[index + 1];

  return activeEvents.filter((event) => {
    if (!event.eventDate) return false;

    const date = new Date(`${event.eventDate}T00:00:00`);

    return (
      !Number.isNaN(date.getTime()) &&
      date >= monthStart &&
      date < nextMonthStart
    );
  });
});

const currentMonthEvents = monthEvents[0];
const nextMonthEvents = monthEvents[1];

  useEffect(() => {
    setFeaturedIndex(0);
  }, [getMonthKey(today), events.length]);

  if (!activeEvents.length) return null;

  const featuredEvent = currentMonthEvents[featuredIndex];

  return (
    <section className="w-full space-y-10">
      {currentMonthEvents.length > 0 && (
        <section className="space-y-4">
          <div className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#6B8E23] dark:text-[#E6B325]">
                <CalendarDays className="h-4 w-4" />
                <span>Featured Events</span>
              </div>

              <span className="h-5 w-px bg-[#6B8E23]/30 dark:bg-[#E6B325]/30" />

              <h2 className="text-xl font-extrabold text-[#2B2B2B] dark:text-[#FFF8E7] sm:text-2xl">
                {getMonthLabel(today)}
              </h2>
            </div>
          </div>

          <div className="mx-auto w-full max-w-[1600px] px-4 sm:px-6 lg:px-8">
            {featuredEvent && (
              <div
                className="relative cursor-pointer"
                onClick={() => onSelect(featuredEvent)}
              >
                {currentMonthEvents.length > 1 && (
                  <>
                    <button
                      type="button"
                      aria-label="Previous featured event"
                      onClick={(e) => {
                        e.stopPropagation();
                        setFeaturedIndex((index) =>
                          index === 0
                            ? currentMonthEvents.length - 1
                            : index - 1
                        );
                      }}
                      className="absolute -left-5 top-1/2 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/40 bg-black/45 text-white shadow-lg backdrop-blur-sm transition hover:bg-black/70 sm:-left-6 sm:h-12 sm:w-12"
                    >
                      <ChevronLeft className="h-6 w-6" />
                    </button>

                    <button
                      type="button"
                      aria-label="Next featured event"
                      onClick={(e) => {
                        e.stopPropagation();
                        setFeaturedIndex(
                          (index) => (index + 1) % currentMonthEvents.length
                        );
                      }}
                      className="absolute -right-5 top-1/2 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/40 bg-black/45 text-white shadow-lg backdrop-blur-sm transition hover:bg-black/70 sm:-right-6 sm:h-12 sm:w-12"
                    >
                      <ChevronRight className="h-6 w-6" />
                    </button>
                  </>
                )}

                <LayoutA event={featuredEvent} />

                {currentMonthEvents.length > 1 && (
                  <div className="mt-4 flex justify-center gap-2">
                    {currentMonthEvents.map((event, index) => (
                      <button
                        key={event.id}
                        type="button"
                        aria-label={`Show event ${index + 1}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          setFeaturedIndex(index);
                        }}
                        className={`h-2 rounded-full transition-all ${
                          index === featuredIndex
                            ? 'w-7 bg-[#2E7D32]'
                            : 'w-2 bg-[#6B8E23]/40 hover:bg-[#6B8E23]'
                        }`}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

        </section>
      )}

      {nextMonthEvents.length > 0 && (
        <section className="mx-auto max-w-7xl space-y-5 px-4 sm:px-6 lg:px-8">
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#6B8E23] dark:text-[#E6B325]">
              <CalendarDays className="h-4 w-4" />
              Coming Up Next
            </div>
            <h2 className="text-2xl font-extrabold text-[#2B2B2B] dark:text-[#FFF8E7] sm:text-3xl">
              {getMonthLabel(nextMonthStart)}
            </h2>
          </div>

              
<div className="relative">
  {nextMonthEvents.length > 4 && (
    <>
      <button
        type="button"
        aria-label="Previous next-month events"
        onClick={() =>
          setNextMonthIndex((index) =>
            index === 0 ? nextMonthEvents.length - 1 : index - 1
          )
        }
        className="absolute -left-4 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-800 shadow-md transition hover:bg-gray-100 dark:border-white/20 dark:bg-[#1A2316] dark:text-white dark:hover:bg-[#2B3825]"
      >
        <ChevronLeft className="h-5 w-5" />
      </button>

      <button
        type="button"
        aria-label="Next next-month events"
        onClick={() =>
          setNextMonthIndex((index) =>
            (index + 1) % nextMonthEvents.length
          )
        }
        className="absolute -right-4 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-800 shadow-md transition hover:bg-gray-100 dark:border-white/20 dark:bg-[#1A2316] dark:text-white dark:hover:bg-[#2B3825]"
      >
        <ChevronRight className="h-5 w-5" />
      </button>
    </>
  )}

  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
    {nextMonthEvents
      .slice(nextMonthIndex, nextMonthIndex + 4)
      .concat(nextMonthEvents.slice(0, Math.max(0, nextMonthIndex + 4 - nextMonthEvents.length)))
      .map((event) => (
        <article
          key={event.id}
          onClick={() => onSelect(event)}
          className="cursor-pointer overflow-hidden rounded-2xl border border-[#6B8E23]/20 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg dark:bg-[#1A2316]"
        >
          <div className="relative h-48">
            <img
              src={event.image || ''}
              alt={event.title}
              className="h-full w-full object-cover"
              loading="lazy"
            />
          </div>

          <div className="space-y-3 p-4">
            <h3 className="line-clamp-2 text-lg font-bold text-[#2B2B2B] dark:text-[#FFF8E7]">
              {event.title}
            </h3>

            {event.interestHook && (
              <p className="line-clamp-2 text-sm text-gray-600 dark:text-gray-300">
                {event.interestHook}
              </p>
            )}

            <div className="flex items-start gap-2 text-sm text-gray-600 dark:text-gray-300">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                {[event.area, event.location].filter(Boolean).join(', ')}
              </span>
            </div>

            <p className="text-sm text-gray-600 dark:text-gray-300">
              {event.eventDate &&
                new Date(`${event.eventDate}T00:00:00`).toLocaleDateString('en-IN', {
                  weekday: 'short',
                  day: '2-digit',
                  month: 'short',
                })}
              {event.eventTime && `, ${event.eventTime}`}
            </p>

            {event.sourceUrl && (
              <a
                href={event.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="inline-flex rounded-full bg-[#2E7D32] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#256528]"
              >
                View Event
              </a>
            )}
          </div>
        </article>
      ))}
  </div>
</div>
                </section>
      )}

      {monthEvents.slice(2).map((eventsForMonth, index) => {
        if (!eventsForMonth.length) return null;

        const monthStart = monthStarts[index + 2];

        return (
          <section
            key={getMonthKey(monthStart)}
            className="mx-auto max-w-7xl space-y-5 px-4 sm:px-6 lg:px-8"
          >
            <div>
              <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#6B8E23] dark:text-[#E6B325]">
                <CalendarDays className="h-4 w-4" />
                Upcoming Events
              </div>

              <h2 className="text-2xl font-extrabold text-[#2B2B2B] dark:text-[#FFF8E7] sm:text-3xl">
                {getMonthLabel(monthStart)}
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {eventsForMonth.map((event) => (
                <article
                  key={event.id}
                  onClick={() => onSelect(event)}
                  className="cursor-pointer overflow-hidden rounded-2xl border border-[#6B8E23]/20 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg dark:bg-[#1A2316]"
                >
                  <div className="relative h-48">
                    <img
                      src={event.image || ''}
                      alt={event.title}
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                  </div>

                  <div className="space-y-3 p-4">
                    <h3 className="line-clamp-2 text-lg font-bold text-[#2B2B2B] dark:text-[#FFF8E7]">
                      {event.title}
                    </h3>

                    {event.interestHook && (
                      <p className="line-clamp-2 text-sm text-gray-600 dark:text-gray-300">
                        {event.interestHook}
                      </p>
                    )}

                    <div className="flex items-start gap-2 text-sm text-gray-600 dark:text-gray-300">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>
                        {[event.area, event.location]
                          .filter(Boolean)
                          .join(', ')}
                      </span>
                    </div>

                    <p className="text-sm text-gray-600 dark:text-gray-300">
                      {event.eventDate &&
                        new Date(
                          `${event.eventDate}T00:00:00`
                        ).toLocaleDateString('en-IN', {
                          weekday: 'short',
                          day: '2-digit',
                          month: 'short',
                        })}
                      {event.eventTime && `, ${event.eventTime}`}
                    </p>

                    {event.sourceUrl && (
                      <a
                        href={event.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex rounded-full bg-[#2E7D32] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#256528]"
                      >
                        View Event
                      </a>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </section>
        );
      })}
    </section>
  );
}

/* Shared event information */

function EventMeta({ event }: { event: ListingItem }) {
  return (
    <div className="flex flex-wrap gap-3 text-sm text-white">
      {event.eventDate && <span>📅 {event.eventDate}</span>}
      {event.eventTime && <span>⏰ {event.eventTime}</span>}
      <span>📍 {[event.area, event.location].filter(Boolean).join(', ')}</span>
      {event.organizer?.name && <span>👤 {event.organizer.name}</span>}
    </div>
  );
}

function Countdown({ event }: { event: ListingItem }) {
  if (!event.eventDate || !event.eventTime) return null;

  return (
    <EventCountdown
      eventDate={event.eventDate}
      eventTime={event.eventTime}
    />
  );
}

/* STYLE A — Featured Event */

function LayoutA({ event }: { event: ListingItem }) {
  const image = event.image || '';

  return (
    <article className="relative h-[360px] overflow-hidden rounded-3xl sm:h-[380px] lg:h-[400px]">
      {/* Blurred background */}
      <div className="absolute inset-0">
        {image ? (
          <img
            src={image}
            alt=""
            aria-hidden="true"
            className="h-full w-full scale-110 object-cover blur-2xl"
          />
        ) : (
          <div className="h-full w-full bg-gradient-to-br from-[#24351f] via-[#162015] to-[#0d120c]" />
        )}

        <div className="absolute inset-0 bg-black/55" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/45 to-black/25" />
      </div>

      {/* Content */}
      <div className="relative z-10 flex h-full items-center px-6 py-6 sm:px-10 lg:px-14">
        <div className="flex w-full items-center justify-between gap-6 lg:gap-10">
          {/* Left content */}
          <div className="min-w-0 flex-1 text-white">
            {event.eventDate && (
              <p className="mb-3 text-sm font-semibold sm:text-base">
                {new Date(`${event.eventDate}T00:00:00`).toLocaleDateString(
                  'en-IN',
                  {
                    weekday: 'short',
                    day: '2-digit',
                    month: 'short',
                  }
                )}
                {event.eventTime && `, ${event.eventTime}`}
              </p>
            )}

            <h2 className="max-w-3xl text-3xl font-extrabold leading-tight sm:text-4xl lg:text-5xl">
              {event.title}
            </h2>

            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm sm:text-base">
              {event.area || event.location ? (
                <span>
                  📍 {[event.area, event.location].filter(Boolean).join(', ')}
                </span>
              ) : null}

              {event.organizer?.name ? (
                <span>👤 {event.organizer.name}</span>
              ) : null}
            </div>

            {event.interestHook && (
              <p className="mt-3 max-w-2xl text-sm text-white/90 sm:text-base">
                {event.interestHook}
              </p>
            )}

            {event.sourceUrl && (
              <a
                href={event.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="mt-5 inline-flex rounded-xl bg-white px-5 py-3 text-sm font-bold text-black transition hover:bg-gray-100"
              >
                View Event
              </a>
            )}
          </div>

          {/* Actual event image */}
          {image && (
            <div className="hidden shrink-0 overflow-hidden rounded-2xl shadow-2xl sm:block">
              <img
                src={image}
                alt={event.title}
                className="h-[260px] w-[190px] object-cover sm:h-[280px] sm:w-[205px] lg:h-[300px] lg:w-[220px]"
              />
            </div>
          )}
        </div>
      </div>
    </article>
  );
}

/* STYLE B — Spotlight */

function LayoutB({ event }: { event: ListingItem }) {
  return (
    <article className="relative h-[400px] overflow-hidden rounded-3xl sm:h-[500px] md:h-[550px]">
      <img src={event.image || ''} alt={event.title} className="absolute inset-0 h-full w-full object-cover" />
      <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/45 to-black/10" />
      <div className="absolute inset-y-0 left-0 flex max-w-2xl flex-col justify-center p-6 text-white md:p-10">
        <span className="mb-3 text-xs font-semibold uppercase tracking-widest text-white/80">Upcoming Event</span>
        <h2 className="text-3xl font-bold md:text-5xl">{event.title}</h2>
        {event.interestHook && <p className="mt-4 max-w-xl text-sm leading-6 text-white/90 md:text-base">{event.interestHook}</p>}
        <div className="mt-5"><EventMeta event={event} /></div>
        <div className="mt-5"><Countdown event={event} /></div>
        {event.sourceUrl && (
          <a href={event.sourceUrl} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} className="mt-5 inline-flex w-fit rounded-full bg-white px-6 py-3 text-sm font-semibold text-black transition hover:bg-gray-100">
            Explore Event
          </a>
        )}
      </div>
    </article>
  );
}

/* STYLE C — Experience */

function LayoutC({ event }: { event: ListingItem }) {
  return (
    <article className="relative h-[400px] overflow-hidden rounded-3xl sm:h-[500px] md:h-[550px]">
      <img src={event.image || ''} alt={event.title} className="absolute inset-0 h-full w-full object-cover" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/10" />
      <div className="absolute bottom-6 left-6 right-6 max-w-2xl text-white md:bottom-10 md:left-10">
        <div className="rounded-2xl bg-black/35 p-5 backdrop-blur-sm md:p-6">
          {event.interestHook && <p className="text-sm font-medium text-white/90 md:text-base">{event.interestHook}</p>}
          <h2 className="mt-2 text-3xl font-bold md:text-4xl">{event.title}</h2>
          <div className="mt-4"><EventMeta event={event} /></div>
          <div className="mt-4"><Countdown event={event} /></div>
          {event.sourceUrl && (
            <a href={event.sourceUrl} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} className="mt-4 inline-flex rounded-full bg-white px-6 py-3 text-sm font-semibold text-black transition hover:bg-gray-100">
              View Details
            </a>
          )}
        </div>
      </div>
    </article>
  );
}

/* STYLE D — Community Pick */

function LayoutD({ event }: { event: ListingItem }) {
  return (
    <article className="relative h-[400px] overflow-hidden rounded-3xl sm:h-[500px] md:h-[550px]">
      <img src={event.image || ''} alt={event.title} className="absolute inset-0 h-full w-full object-cover" />
      <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/40 to-transparent" />
      <div className="absolute inset-y-0 left-0 flex max-w-2xl flex-col justify-center p-6 text-white md:p-10">
        <span className="text-xs font-bold uppercase tracking-widest text-white/80">Community Pick</span>
        <h2 className="mt-2 text-3xl font-bold md:text-5xl">{event.title}</h2>
        {event.interestHook && <p className="mt-3 max-w-xl text-sm leading-6 text-white/90 md:text-base">{event.interestHook}</p>}
        <div className="mt-4"><EventMeta event={event} /></div>
        <div className="mt-4"><Countdown event={event} /></div>
        {event.sourceUrl && (
          <a href={event.sourceUrl} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} className="mt-4 inline-flex w-fit rounded-full bg-white px-6 py-3 text-sm font-semibold text-black transition hover:bg-gray-100">
            Discover Event
          </a>
        )}
      </div>
    </article>
  );
}
