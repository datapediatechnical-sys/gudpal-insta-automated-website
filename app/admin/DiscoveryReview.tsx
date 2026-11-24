
'use client';

import { useCallback, useEffect, useState } from 'react';
import { CalendarDays, Check, ExternalLink, RefreshCw, Search, X } from 'lucide-react';

type Section =
  | 'Meetups & Socials'
  | 'Events & Shows'
  | 'Tours & Escapes'
  | 'Fun Activities'
  | 'Health & Wellness'
  | 'Stores';

type Discovery = {
  id: number;
  title: string;
  image_url?: string | null;
  description: string | null;
  city: string | null;
  event_date: string | null;
  start_time: string | null;
  venue: string | null;
  address: string | null;
  price: string | null;
  price_type: string | null;
  age_minimum: number | null;
  age_maximum: number | null;
  organizer: string | null;
  source_name: string;
  source_url: string;
  ticket_url: string | null;
  organizer_source_url: string | null;
  original_platform: string | null;
  discovered_categories: string[];
  relevance_category: 'senior_relevant' | 'likely_relevant' | 'uncertain' | 'other';
  relevance_reason: string | null;
  recommended_category: string | null;
  category_reason: string | null;
  review_status: 'Pending review' | 'Published' | 'Rejected';
  admin_category: string | null;
  discovered_at: string;
};

const categories: Section[] = [
  'Meetups & Socials',
  'Events & Shows',
  'Tours & Escapes',
  'Fun Activities',
  'Health & Wellness',
  'Stores',
];

const categoryLabels: Record<string, Section> = {
  meetups: 'Meetups & Socials',
  events: 'Events & Shows',
  travel: 'Tours & Escapes',
  activities: 'Fun Activities',
  health: 'Health & Wellness',
  stores: 'Stores',
};

const relevanceLabels = {
  senior_relevant: 'Senior-specific / age eligible',
  likely_relevant: 'Likely relevant',
  uncertain: 'Needs human review',
  other: 'Other event',
};

const relevanceStyles = {
  senior_relevant: 'bg-emerald-50 text-emerald-700',
  likely_relevant: 'bg-blue-50 text-blue-700',
  uncertain: 'bg-amber-50 text-amber-800',
  other: 'bg-gray-100 text-gray-600',
};

function formatDate(value: string | null) {
  if (!value) return 'Date not available';

  const date = new Date(`${value.slice(0, 10)}T12:00:00`);

  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
}

export default function DiscoveryReview() {
  const [discoveries, setDiscoveries] = useState<Discovery[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('New events');
  const [selected, setSelected] = useState<Discovery | null>(null);
  const [targetCategory, setTargetCategory] =
    useState<Section>('Events & Shows');
  const [saving, setSaving] = useState(false);
  const [startingDiscovery, setStartingDiscovery] = useState(false);
  const [discoveryJobId, setDiscoveryJobId] = useState('');
  const [discoveryJobStatus, setDiscoveryJobStatus] = useState('');
  const [discoveryStats, setDiscoveryStats] = useState<Record<string, number> | null>(null);
  const [targetAge, setTargetAge] = useState('50');
  const [batchSize, setBatchSize] = useState('10');
  const [sourceMode, setSourceMode] = useState('internet_only');
  const [searchQuery, setSearchQuery] = useState('');
  const [sourceList, setSourceList] = useState<Array<{id:number;name:string;source_type:string;base_url:string;listing_urls:string[]}>>([]);
  const [officialSource, setOfficialSource] = useState('all');
  const [thirdPartySource, setThirdPartySource] = useState('all');
  const [newSourceName, setNewSourceName] = useState('');
  const [newSourceUrl, setNewSourceUrl] = useState('');
  const [newSourceType, setNewSourceType] = useState('official_organizer');

  const loadDiscoveries = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/discoveries', {
        cache: 'no-store',
      });

      if (!response.ok) {
        throw new Error('Could not load discoveries from Neon.');
      }

      const data = await response.json();
      setDiscoveries(data.discoveries ?? []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load discoveries.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const startDiscovery = async () => {
  if (startingDiscovery || discoveryJobStatus === 'running') return;

  setStartingDiscovery(true);
  setError('');
  setNotice('');
  setDiscoveryStats(null);

  try {
    const response = await fetch('/api/discovery-jobs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ limit: Number(batchSize), target_age: Number(targetAge), location: 'Delhi NCR', source_mode: sourceMode, official_source: officialSource, third_party_source: thirdPartySource,search_query: searchQuery.trim(), }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || data.detail || 'Could not start discovery.');
    }

    setDiscoveryJobId(data.job_id);
    setDiscoveryJobStatus(data.status);
    setNotice('Event discovery has started. Please wait for the scan to finish.');
  } catch (err) {
    setError(
      err instanceof Error ? err.message : 'Failed to start discovery.'
    );
  } finally {
    setStartingDiscovery(false);
  }
};

useEffect(() => {
  if (!discoveryJobId || discoveryJobStatus !== 'running') return;

  let cancelled = false;
  let timeout: ReturnType<typeof setTimeout>;

  const checkJob = async () => {
    try {
      const response = await fetch(
        `/api/discovery-jobs/${discoveryJobId}`,
        { cache: 'no-store' }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || data.detail || 'Could not check discovery status.');
      }

      if (cancelled) return;

      if (data.status === 'completed') {
        setDiscoveryJobStatus('completed');
        setDiscoveryStats(data.stats ?? null);
        setNotice('Discovery completed. Your new records have been loaded.');
        await loadDiscoveries();
      } else if (data.status === 'failed') {
        setDiscoveryJobStatus('failed');
        setError(data.error || 'The discovery job failed.');
      } else {
        timeout = setTimeout(checkJob, 2000);
      }
    } catch (err) {
      if (cancelled) return;

      setError(
        err instanceof Error ? err.message : 'Could not check discovery status.'
      );
      setDiscoveryJobStatus('failed');
    }
  };

  timeout = setTimeout(checkJob, 1500);

  return () => {
    cancelled = true;
    clearTimeout(timeout);
  };
}, [discoveryJobId, discoveryJobStatus, loadDiscoveries]);

  useEffect(() => {
    let cancelled = false;

    const initializeDiscoverySession = async () => {
      const sessionKey = 'gudpals-discovery-session-active';
      const isFreshSession = !sessionStorage.getItem(sessionKey);

      if (isFreshSession) {
        try {
          await fetch('/api/discovery-cleanup', {
            method: 'POST',
            cache: 'no-store',
          });
        } catch {
          // The next discovery run also replaces temporary records.
        }

        sessionStorage.setItem(sessionKey, '1');
      }

      if (!cancelled) {
        await loadDiscoveries();
      }
    };

    initializeDiscoverySession();

    return () => {
      cancelled = true;
    };
  }, [loadDiscoveries]);

  useEffect(() => {
    fetch('/api/discovery-sources', { cache: 'no-store' })
      .then((response) => response.ok ? response.json() : Promise.reject(new Error('Could not load source registry.')))
      .then((data) => setSourceList(data.sources ?? []))
      .catch((err) => setError(err instanceof Error ? err.message : 'Could not load sources.'));
  }, []);

  const addDiscoverySource = async () => {
    if (!newSourceName.trim() || !newSourceUrl.trim()) return;
    try {
      const response = await fetch('/api/discovery-sources', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newSourceName, base_url: newSourceUrl, source_type: newSourceType, listing_urls: [newSourceUrl] }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not add source.');
      setSourceList((current) => [...current.filter((item) => item.id !== data.source.id), data.source]);
      setNewSourceName(''); setNewSourceUrl('');
      setNotice('Source added. Its homepage will be checked for event links.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add source.');
    }
  };

    const deleteDiscoverySource = async (id: number, name: string) => {
    if (!window.confirm(`Delete "${name}" from discovery sources?`)) return;

    try {
      const response = await fetch('/api/discovery-sources', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Could not delete source.');
      }

      setSourceList((current) => current.filter((item) => item.id !== id));
      setNotice(`"${name}" was removed from discovery sources.`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not delete source.'
      );
    }
  };

  const filtered = discoveries.filter((event) => {
    const matchesStatus =
      statusFilter === 'New events'
        ? event.review_status === 'Pending review'
        : statusFilter === 'All statuses' ||
           event.review_status === statusFilter;

    const searchText = [
      event.title,
      event.city,
      event.venue,
      event.address,
      event.description,
      event.organizer,
      event.source_name,
      event.original_platform,
      event.recommended_category,
      event.category_reason,
      event.relevance_reason,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();

    return matchesStatus && searchText.includes(query.toLowerCase());
  });

  const publish = async () => {
    if (!selected || saving) return;

    setSaving(true);
    setNotice('');

    try {
      const response = await fetch(
        `/api/discoveries/${selected.id}/publish`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ category: targetCategory }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Could not publish this event.');
      }

      setNotice(`"${selected.title}" was published successfully.`);
      setSelected(null);
      await loadDiscoveries();
    } catch (err) {
      setNotice(
        err instanceof Error ? err.message : 'Publishing failed.'
      );
    } finally {
      setSaving(false);
    }
  };

  const reject = async (event: Discovery) => {
    if (!window.confirm(`Reject "${event.title}"?`)) return;

    setNotice('');

    try {
      const response = await fetch(
        `/api/discoveries/${event.id}/reject`,
        { method: 'POST' }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Could not reject this discovery.');
      }

      setNotice(`"${event.title}" was rejected.`);
      await loadDiscoveries();
    } catch (err) {
      setNotice(
        err instanceof Error ? err.message : 'Reject action failed.'
      );
    }
  };

  const openReview = (event: Discovery) => {
    setSelected(event);

    const recommendation = event.recommended_category
      ? categoryLabels[event.recommended_category]
      : undefined;

    setTargetCategory(recommendation || 'Events & Shows');
  };

  return (
    <section className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h2 className="text-2xl font-bold">Event discovery review</h2>
          <p className="mt-1 text-sm text-gray-500">
            Discover upcoming Delhi NCR events for your selected audience. Choose a search source and optionally provide a custom search query. Review every result before publishing.
          </p>
        </div>

        <div className="flex flex-wrap items-end gap-2">
          {statusFilter === 'New events' && (
            <>
              <label className="text-xs font-medium text-gray-600">Target age
                <select value={targetAge} onChange={(event) => setTargetAge(event.target.value)} className="mt-1 block rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-800">
                  {Array.from({ length: 83 }, (_, index) => index + 18).map((age) => <option key={age} value={age}>{age}+</option>)}
                </select>
              </label>
              <label className="text-xs font-medium text-gray-600">
                Search query
                <input
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="e.g. Delhi NCR classical music events"
                  className="mt-1 block w-64 rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-800 outline-none focus:border-lime-600"
                />
              </label>
              <label className="text-xs font-medium text-gray-600">Batch size
                <select value={batchSize} onChange={(event) => setBatchSize(event.target.value)} className="mt-1 block rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-800">
                  <option value="10">10 events</option><option value="20">20 events</option>
                </select>
              </label>
              <label className="text-xs font-medium text-gray-600">Search source
                <select value={sourceMode} onChange={(event) => { setSourceMode(event.target.value); setOfficialSource('all'); setThirdPartySource('all'); }} className="mt-1 block rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-800">
                  <option value="internet_only">Internet</option>
                  <option value="official_only">Organizer website</option>
                  <option value="third_party_only">Third-party platform</option>
                  <option value="all">Automatic fallback</option>
                </select>
              </label>
              {sourceMode === 'official_only' && (
                <label className="text-xs font-medium text-gray-600">Organizer
                  <select value={officialSource} onChange={(event) => setOfficialSource(event.target.value)} className="mt-1 block max-w-56 rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-800">
                    <option value="all">All approved organizers</option>
                    {sourceList.filter((item) => item.source_type === 'official_organizer').map((item) => <option key={item.id} value={item.name}>{item.name}</option>)}
                  </select>
                </label>
              )}
              {sourceMode === 'third_party_only' && (
                <label className="text-xs font-medium text-gray-600">Platform
                  <select value={thirdPartySource} onChange={(event) => setThirdPartySource(event.target.value)} className="mt-1 block max-w-48 rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-800">
                    <option value="all">All platforms</option>
                    {sourceList.filter((item) => item.source_type === 'third_party').map((item) => <option key={item.id} value={item.name}>{item.name}</option>)}
                  </select>
                </label>
              )}
            </>
          )}
          {statusFilter === 'New events' && (
            <button
              onClick={startDiscovery}
              disabled={startingDiscovery || discoveryJobStatus === 'running'}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#25391b] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#344b25] disabled:opacity-50"
            >
              <RefreshCw
                size={16}
                className={
                  discoveryJobStatus === 'running' ? 'animate-spin' : ''
                }
              />
              {startingDiscovery
                ? 'Starting...'
                : discoveryJobStatus === 'running'
                  ? 'Discovering...'
                  : 'Discover New Events'}
            </button>
          )}

          <button
            onClick={loadDiscoveries}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold hover:bg-gray-50 disabled:opacity-50"
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>
      </div>

      {notice && (
        <div className="rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm text-blue-900">
          {notice}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      <details className="rounded-xl border border-[#e6e8e0] bg-white p-4">
        <summary className="cursor-pointer text-sm font-semibold text-gray-800">Manage discovery sources ({sourceList.length})</summary>
        <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_1.4fr_180px_auto]">
          <input value={newSourceName} onChange={(event) => setNewSourceName(event.target.value)} placeholder="Organisation / platform name" className="rounded-lg border border-gray-200 px-3 py-2 text-sm" />
          <input value={newSourceUrl} onChange={(event) => setNewSourceUrl(event.target.value)} placeholder="https://official-website.com/events" className="rounded-lg border border-gray-200 px-3 py-2 text-sm" />
          <select value={newSourceType} onChange={(event) => setNewSourceType(event.target.value)} className="rounded-lg border border-gray-200 px-3 py-2 text-sm"><option value="official_organizer">Official organiser</option><option value="third_party">Third-party platform</option></select>
          <button onClick={addDiscoverySource} className="rounded-lg bg-[#25391b] px-3 py-2 text-sm font-semibold text-white">Add source</button>
        </div>
        <div className="mt-3 space-y-2">
          {sourceList.map((source) => (
            <div
              key={source.id}
              className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-2 text-xs"
            >
              <div className="min-w-0 flex-1">
                <p className="font-medium text-gray-800">{source.name}</p>

                <div className="mt-1 flex flex-wrap items-center gap-3">
                  <a
                    href={source.base_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#557634] hover:underline"
                  >
                    {source.base_url}
                  </a>

                  <span className="text-gray-500">
                    {source.source_type === 'official_organizer'
                      ? 'Official organiser'
                      : 'Third-party'}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => deleteDiscoverySource(source.id, source.name)}
                className="rounded-lg border border-red-200 px-3 py-1.5 font-semibold text-red-600 hover:bg-red-50"
              >
                Delete
              </button>
            </div>
          ))}
        </div>
      </details>

      {discoveryJobStatus === 'running' && (
        <div className="rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm text-blue-900">
          {sourceMode === 'internet_only'
            ? 'Python is searching the internet for Delhi NCR events. This may take some time.'
            : sourceMode === 'official_only'
              ? `Python is searching ${
                  officialSource === 'all'
                    ? 'approved organiser websites'
                    : `the selected organiser: ${officialSource}`
                } for Delhi NCR events. This may take some time.`
              : sourceMode === 'third_party_only'
                ? `Python is searching ${
                    thirdPartySource === 'all'
                      ? 'approved third-party event platforms'
                      : `the selected platform: ${thirdPartySource}`
                  } for Delhi NCR events. This may take some time.`
                : 'Python is searching the internet, approved organiser websites and event platforms for Delhi NCR events. This may take some time.'}
        </div>
      )}

{discoveryStats && (
  <div className="rounded-xl border border-emerald-100 bg-emerald-50 p-4">
    <p className="font-semibold text-emerald-900">
      Discovery completed successfully
    </p>

    <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {[
        ['Fetched', discoveryStats.fetched],
        ['Senior-specific', discoveryStats.senior_relevant],
        ['Likely relevant', discoveryStats.likely_relevant],
        ['Uncertain', discoveryStats.uncertain],
        ['Other', discoveryStats.other],
        ['Saved to Neon', discoveryStats.saved_to_discovery],
        ['Already reviewed', discoveryStats.already_reviewed],
        ['Duplicates', discoveryStats.duplicates],
        ['Failed', discoveryStats.failed],
      ].map(([label, value]) => (
        <div key={label}>
          <p className="text-xs text-emerald-700">{label}</p>
          <p className="mt-1 text-xl font-bold text-emerald-950">
            {value}
          </p>
        </div>
      ))}
    </div>
  </div>
)}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {(
          [
            ['Senior-specific', 'senior_relevant'],
            ['Likely relevant', 'likely_relevant'],
            ['Uncertain', 'uncertain'],
            ['Other', 'other'],
          ] as const
        ).map(([label, key]) => (
          <div
            key={key}
            className="rounded-xl border border-[#e6e8e0] bg-white p-4"
          >
            <p className="text-sm text-gray-500">{label}</p>
            <p className="mt-1 text-2xl font-bold">
              {discoveries.filter(
                (event) =>
                  event.review_status === 'Pending review' &&
                  event.relevance_category === key
              ).length}
            </p>
            <p className="text-xs text-gray-400">Pending review</p>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-[#e6e8e0] bg-white p-4 sm:flex-row">
        <div className="relative flex-1">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
          />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search title, city or source..."
            className="w-full rounded-xl border border-gray-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-lime-600"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
          className="rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm"
        >
          <option>New events</option>
          <option>Pending review</option>
          <option>Published</option>
          <option>Rejected</option>
          <option>All statuses</option>
        </select>
      </div>

      {loading ? (
        <div className="rounded-2xl border border-[#e6e8e0] bg-white p-10 text-center text-sm text-gray-500">
          Loading discoveries...
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#e6e8e0] bg-white p-10 text-center">
          <CalendarDays size={24} className="mx-auto text-gray-400" />
          <p className="mt-3 font-semibold">No discoveries found</p>
          <p className="mt-1 text-sm text-gray-500">
            Try another status or search term.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((event) => (
            <article
              key={event.id}
              className="rounded-2xl border border-[#e6e8e0] bg-white p-5"
            >
              {event.image_url && <img src={event.image_url} alt="" loading="lazy" className="mb-3 h-40 w-full rounded-lg object-cover" />}
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${relevanceStyles[event.relevance_category]}`}
                >
                  {relevanceLabels[event.relevance_category]}
                </span>

                <span className="rounded-full bg-gray-100 px-3 py-1 text-xs text-gray-600">
                  {event.review_status}
                </span>

                {event.age_minimum !== null && (
                  <span className="rounded-full bg-blue-50 px-3 py-1 text-xs text-blue-700">
                    Minimum age: {event.age_minimum}+
                  </span>
                )}

                {event.age_maximum !== null && (
                  <span className="rounded-full bg-blue-50 px-3 py-1 text-xs text-blue-700">
                    Maximum age: {event.age_maximum}
                  </span>
                )}
              </div>

              <h3 className="mt-3 text-lg font-bold">{event.title}</h3>

              <p className="mt-1 text-sm text-gray-500">
                {event.city || 'City not identified'} ·{' '}
                {formatDate(event.event_date)}
                {event.start_time ? ` · ${event.start_time}` : ''}
              </p>

              {(event.venue || event.address) && (
                <p className="mt-1 text-sm text-gray-500">
                  {event.venue || event.address}
                  {event.venue && event.address && event.venue !== event.address
                    ? ` · ${event.address}`
                    : ''}
                </p>
              )}

              <p className="mt-3 whitespace-pre-line text-sm leading-6 text-gray-700">
                {event.description || 'No description available.'}
              </p>

              <div className="mt-4 grid gap-3 rounded-xl bg-[#f8f9f5] p-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">
                    Python relevance reason
                  </p>
                  <p className="mt-1 text-sm text-gray-700">
                    {event.relevance_reason || 'No reason provided.'}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">
                    Suggested Gudpals category
                  </p>
                  <p className="mt-1 text-sm font-semibold text-gray-800">
                    {event.recommended_category
                      ? categoryLabels[event.recommended_category] ||
                        event.recommended_category
                      : 'No recommendation'}
                  </p>
                  <p className="mt-1 text-xs text-gray-500">
                    {event.category_reason || ''}
                  </p>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-gray-500">
                <span>Source: {event.source_name}</span>
                {event.original_platform && (
                  <span>Platform: {event.original_platform}</span>
                )}
                {event.organizer && (
                  <span>Organizer: {event.organizer}</span>
                )}
                {event.price && <span>Price: {event.price}</span>}
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-gray-100 pt-4">
                <a
                  href={event.source_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#557634] hover:underline"
                >
                  View source <ExternalLink size={13} />
                </a>
                {event.organizer_source_url && event.organizer_source_url !== event.source_url && (
                  <a href={event.organizer_source_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-[#557634] hover:underline">
                    Organiser website <ExternalLink size={13} />
                  </a>
                )}
                {event.ticket_url && (
                  <a href={event.ticket_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-[#557634] hover:underline">
                    Registration / tickets <ExternalLink size={13} />
                  </a>
                )}

                {event.review_status === 'Pending review' && (
                  <div className="ml-auto flex gap-2">
                    <button
                      onClick={() => reject(event)}
                      className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-600 hover:bg-red-50"
                    >
                      <X size={14} /> Reject
                    </button>

                    <button
                      onClick={() => openReview(event)}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#25391b] px-3 py-2 text-xs font-semibold text-white hover:bg-[#344b25]"
                    >
                      <Check size={14} /> Review & publish
                    </button>
                  </div>
                )}

                {event.review_status === 'Published' && event.admin_category && (
                  <span className="ml-auto text-xs font-semibold text-emerald-700">
                    Published in {event.admin_category}
                  </span>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {selected && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/45 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="discovery-approve-title"
        >
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-[#64833f]">
                  Discovery approval
                </p>
                <h2
                  id="discovery-approve-title"
                  className="mt-2 text-xl font-bold"
                >
                  Choose a website section
                </h2>
              </div>

              <button
                onClick={() => setSelected(null)}
                aria-label="Close"
                className="rounded-lg p-2 text-gray-500"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mt-4 rounded-xl bg-gray-50 p-4">
              <p className="font-semibold">{selected.title}</p>
              <p className="mt-1 text-sm text-gray-500">
                {selected.city || 'City not identified'} ·{' '}
                {formatDate(selected.event_date)}
              </p>
            </div>

            <label className="mt-5 block text-sm font-semibold">
              Publish to
              <select
                value={targetCategory}
                onChange={(event) =>
                  setTargetCategory(event.target.value as Section)
                }
                className="mt-2 w-full rounded-xl border border-gray-200 bg-white px-3 py-3 font-normal"
              >
                {categories.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </label>

            {selected.age_maximum !== null &&
              selected.age_maximum < Number(targetAge) && (
                <p className="mt-3 rounded-lg bg-amber-50 p-3 text-xs leading-5 text-amber-900">
                  This event has a maximum age below your selected target. Check its eligibility
                  carefully before publishing it for the Gudpals audience.
                </p>
              )}

            <p className="mt-3 text-xs leading-5 text-gray-500">
              Publishing creates a record in the public events table. The
              final category is your choice, not Python's recommendation.
            </p>

            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => setSelected(null)}
                disabled={saving}
                className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold"
              >
                Cancel
              </button>

              <button
                onClick={publish}
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-[#25391b] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
              >
                <Check size={16} />
                {saving ? 'Publishing...' : 'Approve & publish'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
