'use client';

import DiscoveryReview from './DiscoveryReview';
import { useEffect, useMemo, useState } from 'react';
import { Activity, ArrowUpRight, Bell, CalendarDays, Check, ChevronRight, CircleHelp, Compass, Eye, Filter, Heart, LayoutDashboard, LogOut, Menu, PartyPopper, Plus, Search, Settings, ShieldCheck, ShoppingBag, Sparkles, Trash2, Users, X } from 'lucide-react';

type Section = 'Meetups & Socials' | 'Events & Shows' | 'Tours & Escapes' | 'Fun Activities' | 'Health & Wellness' | 'Stores';
type Status = 'Pending review' | 'Published' | 'Rejected';
type EventRecord = { id: number; title: string; city: string; date: string; category: Section; status: Status; price: string; image: string };
const PUBLISHED_STORAGE_KEY = 'gudpals_admin_published_events';
const ADMIN_EVENTS_STORAGE_KEY = 'gudpals_admin_event_records';
const sectionToCategory: Record<Section, 'meetups' | 'events' | 'travel' | 'activities' | 'health' | 'stores'> = {
  'Meetups & Socials': 'meetups', 'Events & Shows': 'events', 'Tours & Escapes': 'travel',
  'Fun Activities': 'activities', 'Health & Wellness': 'health', Stores: 'stores',
};
const sections: { name: Section; icon: typeof Users }[] = [
  { name: 'Meetups & Socials', icon: Users }, { name: 'Events & Shows', icon: PartyPopper },
  { name: 'Tours & Escapes', icon: Compass }, { name: 'Fun Activities', icon: Sparkles },
  { name: 'Health & Wellness', icon: Heart }, { name: 'Stores', icon: ShoppingBag },
];
type View = 'Overview' | 'Event Discovery' | 'Pending Approvals' | 'Published Events' | Section | 'User Analytics' | 'Settings'| 'Instagram Publish';

function SettingsPanel() {
  const [ownerName, setOwnerName] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');

  useEffect(() => {
    async function loadOwnerSettings() {
      try {
        const response = await fetch('/api/admin/settings', {
          cache: 'no-store',
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.error || 'Unable to load owner settings.'
          );
        }

        setOwnerName(data.owner.name);
        setOwnerEmail(data.owner.email);
      } catch (error) {
        console.error('Failed to load owner settings:', error);
        setMessage('Unable to load owner information.');
      } finally {
        setLoading(false);
      }
    }

    loadOwnerSettings();
  }, []);

  async function updateOwnerInformation() {
    setMessage('');

    const currentPassword = window.prompt(
      'Enter your current password:'
    );

    if (currentPassword === null) {
      return;
    }

    const currentPin = window.prompt(
      'Enter your current 6-digit PIN:'
    );

    if (currentPin === null) {
      return;
    }

    try {
      setLoading(true);

      const response = await fetch('/api/admin/settings/owner', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: ownerName,
          email: ownerEmail,
          currentPassword,
          currentPin,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || 'Unable to update owner information.'
        );
      }

      setOwnerName(data.owner.name);
      setOwnerEmail(data.owner.email);
      setMessage('Owner information updated successfully.');
    } catch (error) {
      console.error('Owner information update error:', error);

      setMessage(
        error instanceof Error
          ? error.message
          : 'Unable to update owner information.'
      );
    } finally {
      setLoading(false);
    }
  }

  async function changePassword() {
    setMessage('');

    const currentPassword = window.prompt(
      'Enter your current password:'
    );

    if (currentPassword === null) {
      return;
    }

    const newPassword = window.prompt(
      'Enter your new password (minimum 8 characters):'
    );

    if (newPassword === null) {
      return;
    }

    const confirmPassword = window.prompt(
      'Confirm your new password:'
    );

    if (confirmPassword === null) {
      return;
    }

    try {
      setLoading(true);

      const response = await fetch('/api/admin/settings/password', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          currentPassword,
          newPassword,
          confirmPassword,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || 'Unable to change password.'
        );
      }

      setMessage('Password changed successfully.');
    } catch (error) {
      console.error('Password change error:', error);

      setMessage(
        error instanceof Error
          ? error.message
          : 'Unable to change password.'
      );
    } finally {
      setLoading(false);
    }
  }

  async function changePin() {
    setMessage('');

    const currentPin = window.prompt(
      'Enter your current 6-digit PIN:'
    );

    if (currentPin === null) {
      return;
    }

    const newPin = window.prompt(
      'Enter your new 6-digit PIN:'
    );

    if (newPin === null) {
      return;
    }

    const confirmPin = window.prompt(
      'Confirm your new 6-digit PIN:'
    );

    if (confirmPin === null) {
      return;
    }

    try {
      setLoading(true);

      const response = await fetch('/api/admin/settings/pin', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          currentPin,
          newPin,
          confirmPin,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || 'Unable to change PIN.'
        );
      }

      setMessage('PIN changed successfully.');
    } catch (error) {
      console.error('PIN change error:', error);

      setMessage(
        error instanceof Error
          ? error.message
          : 'Unable to change PIN.'
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="max-w-4xl space-y-5">
      <div>
        <h2 className="text-2xl font-bold">Admin settings</h2>
        <p className="mt-1 text-sm text-gray-500">
          Manage your owner account and security credentials.
        </p>
      </div>

      {message && (
        <div className="rounded-xl border border-[#dce7cf] bg-[#f3f8ed] px-4 py-3 text-sm font-medium text-[#3f5d28]">
          {message}
        </div>
      )}

      <div className="rounded-2xl border border-[#e6e8e0] bg-white p-6">
        <div className="flex gap-3">
          <ShieldCheck className="mt-1 shrink-0 text-[#587b32]" />

          <div className="w-full">
            <h3 className="text-lg font-bold">
              Owner information
            </h3>

            <p className="mt-1 text-sm text-gray-500">
              Update the owner name and login email. Current password
              and 6-digit PIN are required for verification.
            </p>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Owner Name
                </label>

                <input
                  type="text"
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  placeholder="Enter owner name"
                  disabled={loading}
                  className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-[#8cab5c] disabled:bg-gray-50"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Owner ID / Email
                </label>

                <input
                  type="email"
                  value={ownerEmail}
                  onChange={(e) => setOwnerEmail(e.target.value)}
                  placeholder="Enter owner email"
                  disabled={loading}
                  className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-[#8cab5c] disabled:bg-gray-50"
                />
              </div>
            </div>

            <button
              type="button"
              disabled={loading}
              onClick={updateOwnerInformation}
              className="mt-5 rounded-xl bg-[#25391b] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#344b25] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading
                ? 'Loading...'
                : 'Update Owner Information'}
            </button>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-[#e6e8e0] bg-white p-6">
        <div className="flex gap-3">
          <ShieldCheck className="mt-1 shrink-0 text-[#587b32]" />

          <div className="w-full">
            <h3 className="text-lg font-bold">
              Change Password
            </h3>

            <p className="mt-1 text-sm text-gray-500">
              Your current password is required before setting a new
              password.
            </p>

            <button
              type="button"
              disabled={loading}
              onClick={changePassword}
              className="mt-5 rounded-xl bg-[#25391b] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#344b25] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? 'Updating...' : 'Change Password'}
            </button>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-[#e6e8e0] bg-white p-6">
        <div className="flex gap-3">
          <ShieldCheck className="mt-1 shrink-0 text-[#587b32]" />

          <div className="w-full">
            <h3 className="text-lg font-bold">
              Change Security PIN
            </h3>

            <p className="mt-1 text-sm text-gray-500">
              Your current 6-digit PIN is required before setting a
              new PIN.
            </p>

            <button
              type="button"
              disabled={loading}
              onClick={changePin}
              className="mt-5 rounded-xl bg-[#25391b] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#344b25] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading
                ? 'Updating...'
                : 'Change Security PIN'}
            </button>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-[#dfe8d5] bg-[#f7faF3] p-5">
        <div className="flex gap-3">
          <ShieldCheck className="mt-1 shrink-0 text-[#587b32]" />

          <div>
            <h3 className="font-bold">
              Security verification
            </h3>

            <p className="mt-1 text-sm leading-6 text-gray-600">
              Changing owner information requires both your current
              password and security PIN. Password changes require the
              current password, while PIN changes require the current
              PIN.
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-[#e6e8e0] bg-white p-5">
        <h3 className="font-bold">Website sections</h3>

        <div className="mt-4 flex flex-wrap gap-2">
          {sections.map((s) => (
            <span
              key={s.name}
              className="rounded-full border border-gray-200 px-3 py-1.5 text-xs"
            >
              {s.name}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function AdminPage() {
  const [view, setView] = useState<View>('Overview');
  const [events, setEvents] = useState<EventRecord[]>([]);
  const [storageLoaded, setStorageLoaded] = useState(false);
  const [analytics, setAnalytics] = useState<{
    registeredUsers: number;
    successfulLogins: number;
    eventViews: number;
    pendingEvents: number;
    publishedEvents: number;
    registrationsByDay: Array<{
      day: string;
      date: string;
      count: number;
    }>;
    publishedBySection: Array<{
      category: string;
      count: number;
    }>;
  } | null>(null);

  const [analyticsLoading, setAnalyticsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function loadAnalytics() {
      try {
        const response = await fetch('/api/admin/analytics', {
          cache: 'no-store',
        });

        if (!response.ok) {
          throw new Error('Failed to load analytics');
        }

        const data = await response.json();

        if (!cancelled) {
          setAnalytics(data);
        }
      } catch (error) {
        console.error('Analytics load failed:', error);
      } finally {
        if (!cancelled) {
          setAnalyticsLoading(false);
        }
      }
    }

    loadAnalytics();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
  let cancelled = false;

  async function loadEvents() {
    try {
      const response = await fetch('/api/events');

      if (!response.ok) {
        throw new Error('Failed to load events from Neon');
      }

      const data = await response.json();

      const loadedEvents: EventRecord[] = data.events.map(
        (event: {
          id: number;
          title: string;
          city: string;
          event_date: string | null;
          category: Section;
          status: Status;
          price: string | null;
          image_url: string | null;
        }) => ({
          id: event.id,
          title: event.title,
          city: event.city,
          date: event.event_date ?? '',
          category: event.category,
          status: event.status,
          price: event.price ?? 'Free',
          image: event.image_url ?? '',
        })
      );

      if (!cancelled) {
        setEvents(loadedEvents);
        setStorageLoaded(true);
      }
    } catch {
      if (!cancelled) {
        setNotice('Could not load events from Neon. Please check the database API.');
        setStorageLoaded(true);
      }
    }
  }

  loadEvents();

  return () => {
    cancelled = true;
  };
}, []);

  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('All statuses');
  const [city, setCity] = useState('New Delhi');
  const [month, setMonth] = useState('2026-11');
  const [searched, setSearched] = useState(false);
  const [selected, setSelected] = useState<EventRecord | null>(null);
  const [instagramEvent, setInstagramEvent] = useState<EventRecord | null>(null);
  const [instagramCaption, setInstagramCaption] = useState('');
  const [instagramHashtags, setInstagramHashtags] = useState('');
  const [instagramPublishing, setInstagramPublishing] = useState(false);
  const [instagramNotice, setInstagramNotice] = useState('');
  const [instagramEditedImage, setInstagramEditedImage] = useState('');
  const [instagramEditPrompt, setInstagramEditPrompt] = useState('');
  const [instagramEditing, setInstagramEditing] = useState(false);
  const [targetSection, setTargetSection] = useState<Section>('Events & Shows');
  const [mobileNav, setMobileNav] = useState(false);
  const [notice, setNotice] = useState('');
  const nav = (v: View) => { setView(v); setMobileNav(false); setQuery(''); setStatus('All statuses'); };
  const filtered = useMemo(() => events.filter(e => {
    const viewMatch = view === 'Pending Approvals' ? e.status === 'Pending review' : view === 'Published Events' ? e.status === 'Published' : sections.some(s => s.name === view) ? e.category === view : true;
    return viewMatch && `${e.title} ${e.city} ${e.category}`.toLowerCase().includes(query.toLowerCase()) && (status === 'All statuses' || e.status === status);
  }), [events, query, status, view]);
  
const publish = async () => {
  if (!selected) return;

  const eventToPublish = selected;
  const section = targetSection;

  try {
    const response = await fetch('/api/events', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: eventToPublish.id,
        status: 'Published',
        category: section,
      }),
    });

    if (!response.ok) {
      throw new Error('Failed to publish event to Neon');
    }

    const published = {
      ...eventToPublish,
      category: section,
      status: 'Published' as const,
    };

    setEvents((old) =>
      old.map((event) =>
        event.id === eventToPublish.id ? published : event
      )
    );

    try {
      const existing = JSON.parse(
        localStorage.getItem(PUBLISHED_STORAGE_KEY) || '[]'
      ) as Array<Record<string, unknown>>;

      const websiteEvent = {
        id: `admin-${eventToPublish.id}`,
        title: eventToPublish.title,
        description: `${eventToPublish.title} in ${eventToPublish.city}.`,
        category: sectionToCategory[section],
        eventDate: eventToPublish.date,
        eventTime: '',
        location: eventToPublish.city,
        area: eventToPublish.city,
        organizer: 'Gudpals',
        image: eventToPublish.image,
        sourceUrl: '',
        isDynamicEvent: true,
        interestHook: `${eventToPublish.title} — explore the details.`,
        adminStatus: 'Published',
        adminSection: section,
        priceLabel: eventToPublish.price,
      };

      const next = [
        ...existing.filter((event) => event.id !== websiteEvent.id),
        websiteEvent,
      ];

      localStorage.setItem(PUBLISHED_STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(new Event('gudpals-published-events-updated'));
    } catch {
      setNotice(
        'Event saved to Neon, but the local website preview could not be updated.'
      );
      setSelected(null);
      return;
    }

    setNotice(`"${eventToPublish.title}" published in Neon and updated in this browser.`);
    setSelected(null);
    setInstagramEvent(published);
    setView('Instagram Publish');
    } catch (error) {
    console.error('Publish failed:', error);
    setNotice('Could not publish the event to Neon. Please try again.');
  }
};

const editInstagramImage = async () => {
  if (!instagramEvent?.image) {
    setInstagramNotice('No event image is available to edit.');
    return;
  }

  if (!instagramEditPrompt.trim()) {
    setInstagramNotice('Please enter an AI editing prompt.');
    return;
  }

  setInstagramEditing(true);
  setInstagramNotice('');

  try {
    const response = await fetch('/api/ai/edit-event-image', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        imageUrl: instagramEvent.image,
        prompt: instagramEditPrompt,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Unable to edit the event image.');
    }

    setInstagramEditedImage(data.image);
    setInstagramNotice('AI-edited image generated successfully.');
  } catch (error) {
    setInstagramNotice(
      error instanceof Error
        ? error.message
        : 'Unable to edit the event image.'
    );
  } finally {
    setInstagramEditing(false);
  }
};

const publishToInstagram = async () => {
  if (!instagramEvent) return;

  setInstagramPublishing(true);
  setInstagramNotice('');

  try {
    const response = await fetch('/api/auth/instagram/publish', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        eventId: instagramEvent.id,
        imageUrl: instagramEvent.image,
        caption: instagramCaption,
        hashtags: instagramHashtags,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Unable to publish to Instagram.');
    }

    setInstagramNotice(data.message);
  } catch (error) {
    setInstagramNotice(
      error instanceof Error
        ? error.message
        : 'Unable to publish to Instagram.'
    );
  } finally {
    setInstagramPublishing(false);
  }
};

  
const reject = async (id: number) => {
  try {
    const response = await fetch('/api/events', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id,
        status: 'Rejected',
      }),
    });

    if (!response.ok) {
      throw new Error('Failed to reject event in Neon');
    }

    setEvents((old) =>
      old.map((event) =>
        event.id === id
          ? { ...event, status: 'Rejected' }
          : event
      )
    );

    setNotice('Event rejected successfully and saved to Neon.');
  } catch (error) {
    console.error('Reject failed:', error);
    setNotice('Could not reject the event in Neon. Please try again.');
  }
};

const deletePublishedEvent = async (id: number) => {
  const event = events.find((item) => item.id === id);

  if (!event || event.status !== 'Published') {
    return;
  }

  const confirmed = window.confirm(
    `Delete "${event.title}"?\n\nThis will permanently remove the published event from Gudpals.`
  );

  if (!confirmed) {
    return;
  }

  try {
    const response = await fetch(`/api/events/${id}`, {
      method: 'DELETE',
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Failed to delete event.');
    }

    setEvents((old) => old.filter((item) => item.id !== id));

    try {
      const existing = JSON.parse(
        localStorage.getItem(PUBLISHED_STORAGE_KEY) || '[]'
      ) as Array<Record<string, unknown>>;

      const next = existing.filter(
        (item) => String(item.id) !== `admin-${id}`
      );

      localStorage.setItem(PUBLISHED_STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(
        new Event('gudpals-published-events-updated')
      );
    } catch (storageError) {
      console.error(
        'Published event local storage cleanup failed:',
        storageError
      );
    }

    setNotice(`"${event.title}" was deleted successfully.`);
  } catch (error) {
    console.error('Delete published event failed:', error);

    setNotice(
      error instanceof Error
        ? error.message
        : 'Could not delete the published event.'
    );
  }
};


  const sidebar = <>
    <div className="flex h-[76px] items-center gap-3 border-b border-white/10 px-5"><div className="grid h-10 w-10 place-items-center rounded-xl bg-lime-400 text-xl font-black text-[#17210e]">g</div><div><p className="text-lg font-bold">gudpals<span className="text-lime-400">.</span></p><p className="text-[10px] uppercase tracking-[.2em] text-white/45">Admin workspace</p></div></div>
    <nav className="flex-1 px-3 py-5"><p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[.18em] text-white/35">Workspace</p>
      <NavItem active={view === 'Overview'} icon={LayoutDashboard} label="Overview" onClick={() => nav('Overview')} /><NavItem active={view === 'Event Discovery'} icon={Search} label="Event Discovery" onClick={() => nav('Event Discovery')} /><NavItem active={view === 'Pending Approvals'} icon={ShieldCheck} label="Pending Approvals" count={events.filter(e => e.status === 'Pending review').length} onClick={() => nav('Pending Approvals')} /><NavItem active={view === 'Published Events'} icon={CalendarDays} label="Published Events" onClick={() => nav('Published Events')} />
      <p className="px-3 pb-2 pt-6 text-[10px] font-semibold uppercase tracking-[.18em] text-white/35">Website sections</p>{sections.map(s => <NavItem key={s.name} active={view === s.name} icon={s.icon} label={s.name} onClick={() => nav(s.name)} />)}
      <p className="px-3 pb-2 pt-6 text-[10px] font-semibold uppercase tracking-[.18em] text-white/35">Insights & controls</p><NavItem active={view === 'User Analytics'} icon={Activity} label="User Analytics" onClick={() => nav('User Analytics')} /><NavItem active={view === 'Settings'} icon={Settings} label="Settings" onClick={() => nav('Settings')} />
    </nav>
    <div className="border-t border-white/10 p-4">
      <div className="flex items-center gap-3 rounded-xl bg-white/5 p-3">
        <div className="grid h-9 w-9 place-items-center rounded-full bg-lime-300/15 font-bold text-lime-300">
          A
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">Owner</p>
          <p className="text-xs text-white/45">Authenticated</p>
        </div>

        <button
          type="button"
          onClick={async () => {
            await fetch('/api/auth/logout', {
              method: 'POST',
            });

            window.location.href = '/';
          }}
          className="rounded-lg p-2 text-white/40 transition hover:bg-white/10 hover:text-red-400"
          aria-label="Log out"
          title="Log out"
        >
          <LogOut size={16} />
        </button>
      </div>
    </div>
  </>;

  return <div className="min-h-screen bg-[#f5f6f1] text-[#1b2118]"><div className="flex min-h-screen">
    <aside className="hidden w-[258px] shrink-0 flex-col bg-[#151d12] text-white lg:flex">{sidebar}</aside>
    {mobileNav && <div className="fixed inset-0 z-50 flex lg:hidden"><button aria-label="Close menu" className="absolute inset-0 bg-black/50" onClick={() => setMobileNav(false)} /><aside className="relative flex w-[280px] flex-col bg-[#151d12] text-white">{sidebar}</aside></div>}
    <main className="min-w-0 flex-1"><header className="sticky top-0 z-20 flex h-[76px] items-center justify-between border-b border-[#e7e9e1] bg-white/90 px-4 backdrop-blur md:px-8"><div className="flex items-center gap-3"><button onClick={() => setMobileNav(true)} aria-label="Open navigation" className="rounded-lg p-2 hover:bg-gray-100 lg:hidden"><Menu size={20}/></button><div><p className="text-xs text-gray-500">Gudpals / Admin</p><h1 className="text-lg font-bold md:text-xl">{view}</h1></div></div><div className="flex items-center gap-3"><span className="hidden rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 sm:inline-flex">Preview mode</span><button aria-label="Notifications" className="relative rounded-xl border border-gray-200 p-2.5 text-gray-600"><Bell size={18}/></button><div className="grid h-9 w-9 place-items-center rounded-full bg-[#dce9c4] text-sm font-bold">A</div></div></header>
    <div className="mx-auto max-w-[1500px] space-y-6 p-4 md:p-8">
      {notice && <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"><CircleHelp size={18} className="mt-0.5 shrink-0"/><p>{notice}</p><button aria-label="Dismiss notice" onClick={() => setNotice('')} className="ml-auto"><X size={16}/></button></div>}
      {view === 'Overview' && <>
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end"><div><p className="text-sm text-gray-500">Tuesday, October 27, 2026</p><h2 className="mt-1 text-2xl font-bold tracking-tight md:text-3xl">Your community at a glance</h2><p className="mt-1 text-sm text-gray-500">Monitor event operations and website activity.</p></div><button onClick={() => nav('Event Discovery')} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#25391b] px-4 py-3 text-sm font-semibold text-white hover:bg-[#344b25]"><Plus size={17}/> Discover events</button></div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><Stat title="Registered users" value={analyticsLoading ? '—' : analytics ? String(analytics.registeredUsers) : '0'} change="Live" sub="Active registered users" icon={Users}/> <Stat title="Website logins" value={analyticsLoading ? '—' : analytics ? String(analytics.successfulLogins) : '0'} change="Live" sub="Successful logins" icon={Activity}/> <Stat title="Pending review" value={analyticsLoading ? '—' : analytics ? String(analytics.pendingEvents).padStart(2, '0') : '0'} change="Needs review" sub="Live event records" icon={ShieldCheck}/> <Stat title="Published events" value={analyticsLoading ? '—' : analytics ? String(analytics.publishedEvents).padStart(2, '0') : '0'} change="Live" sub="Published event records" icon={CalendarDays}/></div>
        <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]"><section className="rounded-2xl border border-[#e6e8e0] bg-white p-5 md:p-6"><h3 className="font-bold">User activity</h3><p className="mt-1 text-sm text-gray-500">User registrations over the last 7 days</p><div className="mt-7 flex h-[210px] items-end gap-3 border-b border-gray-100 pb-2 sm:gap-5">{(analytics?.registrationsByDay ?? []).map((item) => { const maxCount = Math.max(...(analytics?.registrationsByDay ?? []).map((day) => day.count), 1); const height = item.count === 0 ? 4 : Math.max(8, (item.count / maxCount) * 100); return (<div key={item.date} className="flex h-full flex-1 flex-col items-center justify-end gap-2"><div className="flex w-full flex-1 items-end"><div className="w-full rounded-t-lg bg-gradient-to-t from-[#9bc45b] to-[#d7e9b5]" style={{ height: `${height}%` }} title={`${item.count} registration${item.count === 1 ? '' : 's'}`} /></div><span className="text-xs text-gray-400">{item.day}</span></div>); })}</div><p className="mt-4 text-xs text-gray-500">Live registration activity from the user database.</p></section>
          <section className="rounded-2xl border border-[#e6e8e0] bg-white p-5 md:p-6"><div className="flex items-center justify-between"><div><h3 className="font-bold">Section overview</h3><p className="mt-1 text-sm text-gray-500">Published events by section</p></div><button onClick={() => nav('Published Events')} className="text-sm font-semibold text-[#4e6d2d]">View all <ChevronRight className="inline" size={15}/></button></div><div className="mt-5 space-y-4">{sections.map((s,i) => {const n=events.filter(e=>e.category===s.name&&e.status==='Published').length;return <button key={s.name} onClick={()=>nav(s.name)} className="flex w-full items-center gap-3 text-left"><span className="grid h-9 w-9 place-items-center rounded-xl bg-[#f0f4e8] text-[#597a32]"><s.icon size={17}/></span><span className="min-w-0 flex-1"><span className="flex justify-between gap-2 text-sm"><span className="truncate">{s.name}</span><b>{n}</b></span><span className="mt-2 block h-1.5 rounded-full bg-gray-100"><span className="block h-1.5 rounded-full bg-[#8cac58]" style={{width:`${Math.max(8,n*25+(i%3)*8)}%`}}/></span></span></button>})}</div></section></div>
        <section className="overflow-hidden rounded-2xl border border-[#e6e8e0] bg-white"><div className="flex items-center justify-between border-b border-gray-100 p-5 md:px-6"><div><h3 className="font-bold">Events needing attention</h3><p className="mt-1 text-sm text-gray-500">Review before publishing to Gudpals</p></div><button onClick={()=>nav('Pending Approvals')} className="text-sm font-semibold text-[#4e6d2d]">Review queue <ChevronRight className="inline" size={15}/></button></div><EventsTable
  events={events.filter((e) => e.status === 'Pending review').slice(0, 4)}
  onReview={setSelected}
  onReject={reject}
  onDelete={deletePublishedEvent}
/></section>
      </>}
      {view === 'Event Discovery' && <DiscoveryReview />}
      {view === 'Pending Approvals' && <DiscoveryReview />}
      {(view === 'Published Events'||sections.some(s=>s.name===view))&&<section className="overflow-hidden rounded-2xl border border-[#e6e8e0] bg-white"><div className="flex flex-col justify-between gap-4 border-b border-gray-100 p-5 md:flex-row md:items-center md:px-6"><div><h2 className="text-xl font-bold">{view==='Pending Approvals'?'Pending approvals':view==='Published Events'?'Published events':view}</h2><p className="mt-1 text-sm text-gray-500">{filtered.length} sample event(s) · Demo data</p></div><div className="flex flex-col gap-2 sm:flex-row"><div className="relative"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search events..." className="w-full rounded-xl border border-gray-200 py-2.5 pl-9 pr-3 text-sm outline-none sm:w-56"/></div><div className="relative"><Filter size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"/><select value={status} onChange={e=>setStatus(e.target.value)} className="w-full appearance-none rounded-xl border border-gray-200 bg-white py-2.5 pl-9 pr-8 text-sm sm:w-auto"><option>All statuses</option><option>Pending review</option><option>Published</option><option>Rejected</option></select></div></div></div><EventsTable events={filtered} onReview={setSelected} onReject={reject} onDelete={deletePublishedEvent}/></section>}
      {view==='User Analytics'&&<section className="space-y-5"><div><h2 className="text-2xl font-bold">User analytics</h2><p className="mt-1 text-sm text-gray-500">Live user activity from the database.</p></div><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"><Stat title="Registered users" value={analyticsLoading?'—':analytics?String(analytics.registeredUsers):'0'} change="Live" sub="Active registered users" icon={Users}/><Stat title="Successful logins" value={analyticsLoading?'—':analytics?String(analytics.successfulLogins):'0'} change="Live" sub="Successful logins" icon={ShieldCheck}/><Stat title="Event views" value={analyticsLoading?'—':analytics?String(analytics.eventViews):'0'} change="Live" sub="Recorded event views" icon={Eye}/></div><div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm"><div><h3 className="text-lg font-bold">User registrations</h3><p className="mt-1 text-sm text-gray-500">Registrations over the last 7 days.</p></div><div className="mt-7 flex h-[210px] items-end gap-3 border-b border-gray-100 pb-2 sm:gap-5">{(analytics?.registrationsByDay??[]).map((item)=>{const maxCount=Math.max(...(analytics?.registrationsByDay??[]).map((day)=>day.count),1);const height=item.count===0?4:Math.max(8,(item.count/maxCount)*100);return <div key={item.date} className="flex h-full flex-1 flex-col items-center justify-end gap-2"><div className="flex w-full flex-1 items-end"><div className="w-full rounded-t-lg bg-gradient-to-t from-[#9bc45b] to-[#d7e9b5]" style={{height:`${height}%`}} title={`${item.count} registration${item.count===1?'':'s'}`}/></div><span className="text-xs text-gray-400">{item.day}</span></div>})}</div><p className="mt-4 text-xs text-gray-500">Live registration activity from the user database.</p></div><div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm"><div><h3 className="text-lg font-bold">Published events by category</h3><p className="mt-1 text-sm text-gray-500">Current published event distribution.</p></div><div className="mt-6 space-y-4">{(analytics?.publishedBySection??[]).map((item)=>{const total=(analytics?.publishedBySection??[]).reduce((sum,category)=>sum+category.count,0);const percentage=total?Math.round((item.count/total)*100):0;return <div key={item.category}><div className="flex items-center justify-between text-sm"><span className="font-medium text-gray-700">{item.category}</span><span className="text-gray-500">{item.count}</span></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-gray-100"><div className="h-full rounded-full bg-[#9bc45b]" style={{width:`${percentage}%`}}/></div></div>})}</div></div></section>}
      {view === 'Settings' && <SettingsPanel />}
      {view === 'Instagram Publish' && instagramEvent && (<section className="max-w-5xl space-y-6"><div className="mb-6 flex items-center justify-between rounded-2xl border border-gray-200 bg-white p-5"><div><h2 className="text-lg font-bold text-gray-900">Instagram Connection</h2><p className="mt-1 text-sm text-gray-500">Connect the Instagram professional account before publishing.</p></div><button type="button" onClick={() => { window.location.href = '/api/auth/instagram/login'; }} className="rounded-xl bg-black px-5 py-3 text-sm font-bold text-white transition hover:bg-gray-800">Connect Instagram</button></div><div><p className="text-sm font-semibold text-[#587b32]">Instagram publishing</p><h2 className="mt-1 text-2xl font-bold">Publish to Instagram</h2><p className="mt-1 text-sm text-gray-500">Prepare the Instagram post for this GudPals event.</p></div><div className="grid gap-6 lg:grid-cols-2"><div className="rounded-2xl border border-[#e6e8e0] bg-white p-5"><h3 className="font-bold">Event</h3><div className="mt-4 overflow-hidden rounded-2xl border border-gray-100"><div className="aspect-square overflow-hidden bg-gray-100">{instagramEvent.image ? (<img src={instagramEvent.image} alt={instagramEvent.title} className="h-full w-full object-cover" />) : (<div className="flex h-full items-center justify-center text-sm text-gray-400">No event photo available</div>)}</div><div className="p-4"><h4 className="font-bold">{instagramEvent.title}</h4><p className="mt-1 text-sm text-gray-500">{instagramEvent.city} · {instagramEvent.date}</p><span className="mt-3 inline-flex rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">Published on GudPals</span></div></div><div className="mt-5 rounded-2xl border border-[#dfe8d5] bg-[#f7faf3] p-4"><div className="flex items-center gap-2"><Sparkles size={17} className="text-[#587b32]" /><h4 className="font-bold">AI Image Editor</h4></div><p className="mt-1 text-xs leading-5 text-gray-500">Keep the original photo and enhance it with event-specific visual details.</p><textarea rows={5} value={instagramEditPrompt} onChange={(e) => setInstagramEditPrompt(e.target.value)} placeholder="Example: Keep the original photo and people unchanged. Create a clean, professional Instagram event design. Add the event title, date, time and venue in a subtle readable layout." className="mt-4 w-full rounded-xl border border-gray-200 bg-white px-3 py-3 text-sm outline-none focus:border-[#8cac58]" /><button type="button" onClick={editInstagramImage} disabled={instagramEditing || !instagramEvent.image} className="mt-3 inline-flex items-center gap-2 rounded-xl bg-[#25391b] px-4 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"><Sparkles size={16} />{instagramEditing ? 'Editing image...' : 'Edit with Gemini'}</button></div></div><div className="rounded-2xl border border-[#e6e8e0] bg-white p-5"><h3 className="font-bold">Instagram post</h3><label className="mt-5 block text-sm font-semibold">Caption<textarea rows={7} value={instagramCaption} onChange={(e) => setInstagramCaption(e.target.value)} placeholder="Write the Instagram caption..." className="mt-2 w-full rounded-xl border border-gray-200 px-3 py-3 text-sm outline-none focus:border-[#8cac58]" /></label><label className="mt-5 block text-sm font-semibold">Hashtags<textarea rows={3} value={instagramHashtags} onChange={(e) => setInstagramHashtags(e.target.value)} placeholder="#Gudpals #SeniorCitizens #DelhiEvents" className="mt-2 w-full rounded-xl border border-gray-200 px-3 py-3 text-sm outline-none focus:border-[#8cac58]" /></label><div className="mt-6"><h4 className="text-sm font-semibold">Preview</h4><div className="mt-3 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm"><div className="aspect-square overflow-hidden bg-gray-100">{instagramEvent.image ? (<img src={instagramEvent.image} alt={instagramEvent.title} className="h-full w-full object-cover" />) : (<div className="flex h-full items-center justify-center text-sm text-gray-400">No event photo available</div>)}</div><div className="p-4"><p className="text-sm font-semibold">{instagramEvent.title}</p><p className="mt-2 whitespace-pre-wrap text-sm text-gray-700">{instagramCaption || 'Your caption will appear here...'}</p>{instagramHashtags && (<p className="mt-2 whitespace-pre-wrap text-sm text-[#587b32]">{instagramHashtags}</p>)}</div></div></div>{instagramNotice && <p className="mt-4 text-sm font-medium text-[#587b32]">{instagramNotice}</p>}<div className="mt-6 flex justify-end gap-3"><button type="button" onClick={() => setView('Published Events')} className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold">Skip for now</button><button type="button" onClick={publishToInstagram} disabled={instagramPublishing} className="rounded-xl bg-[#25391b] px-5 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60">{instagramPublishing ? 'Publishing...' : 'Publish to Instagram'}</button></div></div></div></section>)}
      <footer className="flex flex-col justify-between gap-2 border-t border-[#e2e5dc] pt-5 text-xs text-gray-400 sm:flex-row"><span>© 2026 Gudpals Admin · Internal workspace</span><span className="flex items-center gap-1"><ShieldCheck size={13}/> Production access not enabled</span></footer>
    </div></main></div>
    {selected&&<div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/45 p-4" role="dialog" aria-modal="true" aria-labelledby="approve-title"><div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl"><div className="flex items-start justify-between"><div><p className="text-xs font-semibold uppercase tracking-widest text-[#64833f]">Event approval</p><h2 id="approve-title" className="mt-2 text-xl font-bold">Choose a website section</h2></div><button onClick={()=>setSelected(null)} aria-label="Close" className="rounded-lg p-2 text-gray-500"><X size={18}/></button></div><div className="mt-4 rounded-xl bg-gray-50 p-4"><p className="font-semibold">{selected.title}</p><p className="mt-1 text-sm text-gray-500">{selected.city} · {selected.date}</p></div><label className="mt-5 block text-sm font-semibold">Publish to<select value={targetSection} onChange={e=>setTargetSection(e.target.value as Section)} className="mt-2 w-full rounded-xl border border-gray-200 bg-white px-3 py-3 font-normal">{sections.map(s=><option key={s.name} value={s.name}>{s.name}</option>)}</select></label><p className="mt-3 text-xs leading-5 text-gray-500">This local preview publishes to the public site in the same browser. Neon persistence and authentication are not connected yet.</p><div className="mt-6 flex justify-end gap-3"><button onClick={()=>setSelected(null)} className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold">Cancel</button><button onClick={publish} className="inline-flex items-center gap-2 rounded-xl bg-[#25391b] px-4 py-2.5 text-sm font-semibold text-white"><Check size={16}/> Approve & publish</button></div></div></div>}
  </div>;
}

function NavItem({active,icon:Icon,label,count,onClick}:{active:boolean;icon:typeof Users;label:string;count?:number;onClick:()=>void}){return <button onClick={onClick} className={`mb-1 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13px] transition ${active?'bg-lime-300 font-bold text-[#18220f]':'text-white/65 hover:bg-white/[.07] hover:text-white'}`}><Icon size={17}/><span className="min-w-0 flex-1 truncate">{label}</span>{count!==undefined&&count>0&&<span className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${active?'bg-black/10':'bg-white/10'}`}>{count}</span>}</button>}
function Stat({title,value,change,sub,icon:Icon}:{title:string;value:string;change:string;sub:string;icon:typeof Users}){return <div className="rounded-2xl border border-[#e6e8e0] bg-white p-5"><div className="flex items-start justify-between"><div><p className="text-sm font-medium text-gray-500">{title}</p><p className="mt-3 text-3xl font-bold tracking-tight">{value}</p></div><div className="grid h-10 w-10 place-items-center rounded-xl bg-[#eff4e7] text-[#587b32]"><Icon size={19}/></div></div><div className="mt-4 flex flex-wrap items-center gap-2"><span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-700"><ArrowUpRight size={13}/>{change}</span><span className="text-xs text-gray-400">{sub}</span></div></div>}
function EventsTable({events,onReview,onReject,onDelete}: {events: EventRecord[];onReview: (event: EventRecord) => void;onReject: (id: number) => void;onDelete: (id: number) => void;}){if(!events.length)return <div className="px-6 py-14 text-center"><CalendarDays size={22} className="mx-auto text-gray-400"/><p className="mt-3 font-semibold">No events found</p><p className="mt-1 text-sm text-gray-500">Try changing the search or filters.</p></div>;return <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left"><thead className="bg-[#fafbf8] text-[11px] uppercase tracking-wider text-gray-400"><tr><th className="px-6 py-3">Event</th><th className="px-4 py-3">Section</th><th className="px-4 py-3">Date & city</th><th className="px-4 py-3">Status</th><th className="px-6 py-3 text-right">Action</th></tr></thead><tbody className="divide-y divide-gray-100">{events.map(e=><tr key={e.id} className="hover:bg-[#fbfcf9]"><td className="px-6 py-4"><div className="font-semibold">{e.title}</div><div className="mt-1 text-xs text-gray-400">Demo source · {e.price}</div></td><td className="px-4 py-4"><span className="rounded-lg bg-gray-100 px-2.5 py-1.5 text-xs text-gray-600">{e.category}</span></td><td className="px-4 py-4"><div className="text-sm font-medium">{new Date(`${e.date}T12:00:00`).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'})}</div><div className="mt-1 text-xs text-gray-400">{e.city}</div></td><td className="px-4 py-4"><span className={`rounded-full px-2.5 py-1.5 text-xs font-semibold ${e.status==='Published'?'bg-emerald-50 text-emerald-700':e.status==='Rejected'?'bg-red-50 text-red-700':'bg-amber-50 text-amber-800'}`}>{e.status}</span></td><td className="px-6 py-4"><div className="flex justify-end gap-2">{e.status === 'Pending review' ? (<><button onClick={() => onReview(e)}className="rounded-lg bg-[#25391b] px-3 py-2 text-xs font-semibold text-white">Review</button><button onClick={() => onReject(e.id)}aria-label={`Reject ${e.title}`}className="rounded-lg border border-gray-200 p-2 text-gray-500 hover:bg-red-50"><X size={15} /></button></>) : e.status === 'Published' ? (<><button onClick={() => onReview(e)}className="rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold">View</button><button onClick={() => onDelete(e.id)}aria-label={`Delete ${e.title}`}className="rounded-lg border border-red-200 p-2 text-red-500 hover:bg-red-50"><Trash2 size={15} /></button></>) : (<button onClick={() => onReview(e)}className="rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold">View</button>)}</div></td></tr>)}</tbody></table></div>}
