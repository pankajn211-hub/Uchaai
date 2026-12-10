import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Database, ShieldAlert, ShieldCheck, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  fetchAdminOverview,
  isDemoCatalogSeeded,
  seedDemoCatalogAdmin,
  updateHomestayStatusAdmin,
  updateHostVerificationAdmin,
  updateReportStatusAdmin,
  updateUserAccountStatusAdmin,
} from '../services/firestoreService';
import { Booking, Homestay, HostProfile, ReportItem, UserPublic } from '../types';
import { StatusText } from '../components/ui/Primitives';

export function AdminDashboardPage() {
  const { user, isAdmin } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState<'hosts' | 'homestays' | 'users' | 'bookings' | 'reports'>('hosts');
  const [loading, setLoading] = useState(true);
  const [seeded, setSeeded] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const [users, setUsers] = useState<UserPublic[]>([]);
  const [hosts, setHosts] = useState<HostProfile[]>([]);
  const [homestays, setHomestays] = useState<Homestay[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [reports, setReports] = useState<ReportItem[]>([]);

  const loadOverview = async () => {
    if (!user || !isAdmin) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [data, isSeeded] = await Promise.all([
        fetchAdminOverview(),
        isDemoCatalogSeeded(),
      ]);
      setUsers(data.users);
      setHosts(data.hosts);
      setHomestays(data.homestays);
      setBookings(data.bookings);
      setReports(data.reports);
      setSeeded(isSeeded);
    } catch (err) {
      showToast('Failed to load admin data', err instanceof Error ? err.message : 'Check permissions.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOverview();
  }, [user, isAdmin]);

  if (!user || !isAdmin) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <ShieldAlert className="h-10 w-10 text-[#B85A3A] mx-auto" />
        <h1 className="mt-4 font-display text-3xl font-semibold text-[#1E2420]">Admin Access Restricted</h1>
        <p className="mt-2 text-sm text-[#4A524D]">
          Only authorized platform administrators verified via server-side security rules can access this console.
        </p>
        <Link to="/" className="mt-6 inline-block px-5 py-2.5 text-sm font-medium text-white bg-[#1B4332] rounded-lg">
          Return Home
        </Link>
      </div>
    );
  }

  const handleSeed = async () => {
    setSeeding(true);
    try {
      const count = await seedDemoCatalogAdmin();
      showToast('Sample catalog seeded', `${count} demonstration records written to Firestore.`, 'success');
      await loadOverview();
    } catch (err) {
      showToast('Seeding error', err instanceof Error ? err.message : 'Could not seed.', 'error');
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E2DDD3] pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#5C4033]">
            Platform Governance
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-[#1E2420]">
            Admin Moderation Console
          </h1>
        </div>
        {!seeded && (
          <button
            type="button"
            disabled={seeding}
            onClick={handleSeed}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#1B4332] rounded-lg hover:bg-[#143326]"
          >
            <Database className="h-4 w-4" />
            {seeding ? 'Seeding...' : 'Initialize Sample Catalog in Firestore'}
          </button>
        )}
      </div>

      {/* KPI Summary */}
      <div className="mt-6 grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="rounded-xl border border-[#E2DDD3] bg-white p-4">
          <p className="text-xs text-[#6B736E]">Users</p>
          <p className="mt-1 font-display text-2xl font-semibold tabular-nums">{users.length}</p>
        </div>
        <div className="rounded-xl border border-[#E2DDD3] bg-white p-4">
          <p className="text-xs text-[#6B736E]">Host Applications</p>
          <p className="mt-1 font-display text-2xl font-semibold tabular-nums">{hosts.length}</p>
        </div>
        <div className="rounded-xl border border-[#E2DDD3] bg-white p-4">
          <p className="text-xs text-[#6B736E]">Homestays</p>
          <p className="mt-1 font-display text-2xl font-semibold tabular-nums">{homestays.length}</p>
        </div>
        <div className="rounded-xl border border-[#E2DDD3] bg-white p-4">
          <p className="text-xs text-[#6B736E]">Bookings</p>
          <p className="mt-1 font-display text-2xl font-semibold tabular-nums">{bookings.length}</p>
        </div>
        <div className="rounded-xl border border-[#E2DDD3] bg-white p-4">
          <p className="text-xs text-[#6B736E]">Open Reports</p>
          <p className="mt-1 font-display text-2xl font-semibold text-[#B85A3A] tabular-nums">
            {reports.filter((r) => r.status === 'open').length}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-6 flex flex-wrap gap-1 p-1 rounded-lg bg-[#EFECE6] w-fit">
        {[
          { id: 'hosts', label: 'Host Verifications' },
          { id: 'homestays', label: 'Homestays' },
          { id: 'users', label: 'Users' },
          { id: 'bookings', label: 'Bookings' },
          { id: 'reports', label: 'Reports' },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id as typeof tab)}
            className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors ${
              tab === item.id ? 'bg-white text-[#1E2420] shadow-sm' : 'text-[#4A524D] hover:text-[#1E2420]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="mt-8">
        {loading ? (
          <p className="text-sm text-[#6B736E]">Loading admin records...</p>
        ) : tab === 'hosts' ? (
          <div className="space-y-4">
            {hosts.length === 0 ? (
              <p className="text-sm text-[#6B736E]">No host verification requests submitted yet.</p>
            ) : (
              hosts.map((h) => (
                <div key={h.uid} className="rounded-xl border border-[#E2DDD3] bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-3">
                      <ShieldCheck className="h-4 w-4 text-[#1B4332]" />
                      <StatusText status={h.verificationStatus} />
                    </div>
                    <h3 className="mt-1 font-semibold text-base text-[#1E2420]">
                      {h.familyName} ({h.primaryHostName})
                    </h3>
                    <p className="text-xs text-[#4A524D]">
                      {h.village}, {h.district}, {h.state} · Ref: {h.idVerificationRef || 'None'}
                    </p>
                    <p className="mt-1 text-xs text-[#6B736E]">{h.familyStory}</p>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={async () => {
                        await updateHostVerificationAdmin(h.uid, 'approved');
                        showToast('Host approved', h.familyName, 'success');
                        await loadOverview();
                      }}
                      className="px-3 py-1.5 text-xs font-medium text-white bg-[#1B4332] rounded-lg"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await updateHostVerificationAdmin(h.uid, 'rejected');
                        showToast('Host rejected', h.familyName, 'info');
                        await loadOverview();
                      }}
                      className="px-3 py-1.5 text-xs font-medium text-[#B85A3A] border border-[#B85A3A]/30 rounded-lg"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        ) : tab === 'homestays' ? (
          <div className="space-y-3">
            {homestays.map((hs) => (
              <div key={hs.id} className="rounded-xl border border-[#E2DDD3] bg-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <StatusText status={hs.status} />
                  <p className="font-semibold text-sm text-[#1E2420] mt-0.5">
                    {hs.homestayName} {hs.isDemo ? '(Demo)' : ''}
                  </p>
                  <p className="text-xs text-[#6B736E]">{hs.village}, {hs.state} · ₹{hs.pricePerNight}/night</p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      await updateHomestayStatusAdmin(hs.id, 'published');
                      showToast('Listing published', hs.homestayName, 'success');
                      await loadOverview();
                    }}
                    className="px-3 py-1.5 text-xs font-medium bg-[#1B4332] text-white rounded-lg"
                  >
                    Publish
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await updateHomestayStatusAdmin(hs.id, 'suspended');
                      showToast('Listing suspended', hs.homestayName, 'info');
                      await loadOverview();
                    }}
                    className="px-3 py-1.5 text-xs font-medium text-[#B85A3A] border border-[#B85A3A]/30 rounded-lg"
                  >
                    Suspend
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : tab === 'users' ? (
          <div className="rounded-xl border border-[#E2DDD3] bg-white divide-y divide-[#E2DDD3]">
            {users.map((u) => (
              <div key={u.uid} className="p-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <Users className="h-4 w-4 text-[#5C4033]" />
                  <div>
                    <p className="text-sm font-semibold text-[#1E2420]">{u.displayName}</p>
                    <p className="text-xs text-[#6B736E]">
                      Role: {u.role} · <StatusText status={u.accountStatus} />
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    const next = u.accountStatus === 'active' ? 'suspended' : 'active';
                    await updateUserAccountStatusAdmin(u.uid, next);
                    showToast(`Account ${next}`, u.displayName, 'info');
                    await loadOverview();
                  }}
                  className="px-3 py-1.5 text-xs font-medium border border-[#E2DDD3] rounded-lg hover:bg-[#F9F8F5]"
                >
                  {u.accountStatus === 'active' ? 'Suspend' : 'Reactivate'}
                </button>
              </div>
            ))}
          </div>
        ) : tab === 'bookings' ? (
          <div className="rounded-xl border border-[#E2DDD3] bg-white divide-y divide-[#E2DDD3]">
            {bookings.map((b) => (
              <div key={b.id} className="p-4 flex items-center justify-between text-xs">
                <div>
                  <StatusText status={b.status} />
                  <p className="font-semibold text-sm text-[#1E2420] mt-0.5">
                    {b.homestayName} · {b.travellerName}
                  </p>
                  <p className="text-[#6B736E] tabular-nums">{b.checkIn} to {b.checkOut}</p>
                </div>
                <span className="font-semibold text-sm tabular-nums">₹{b.totalPrice.toLocaleString('en-IN')}</span>
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-4">
            {reports.length === 0 ? (
              <p className="text-sm text-[#6B736E]">No safety or listing reports found.</p>
            ) : (
              reports.map((r) => (
                <div key={r.id} className="rounded-xl border border-[#E2DDD3] bg-white p-5 flex items-center justify-between gap-4">
                  <div>
                    <StatusText status={r.status} />
                    <p className="font-semibold text-sm text-[#1E2420] mt-1">{r.reason}</p>
                    <p className="text-xs text-[#4A524D] mt-0.5">Target: {r.targetType} ({r.targetId})</p>
                    <p className="text-xs text-[#6B736E] mt-1">{r.details}</p>
                  </div>
                  {r.status !== 'resolved' && (
                    <button
                      type="button"
                      onClick={async () => {
                        await updateReportStatusAdmin(r.id, 'resolved');
                        showToast('Report marked resolved', undefined, 'success');
                        await loadOverview();
                      }}
                      className="px-3 py-1.5 text-xs font-medium bg-[#1B4332] text-white rounded-lg shrink-0"
                    >
                      Mark Resolved
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
