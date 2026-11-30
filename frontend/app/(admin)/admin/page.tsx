"use client";

export const dynamic = "force-dynamic";

import { useEffect, useState, useTransition, useCallback } from "react";
import Link from "next/link";
import {
  ShieldAlert,
  Users,
  CheckCircle2,
  Clock,
  Briefcase,
  Activity,
  PauseCircle,
  PlayCircle,
  AlertTriangle,
  RotateCcw,
  Search,
  ExternalLink,
  ChevronRight,
  Filter,
  X,
  FileText,
  Mail,
  Instagram,
  MapPin,
  MessageSquare,
  Plus,
  RefreshCw,
  Sliders,
  Building2,
  Check,
  XCircle,
} from "lucide-react";
import { api, type AdminMetrics } from "@/lib/api";
import { BrandApproveModal, type BrandApproveTarget } from "@/components/admin/brand-approve-modal";
import { AdminDeleteModal, type DeleteTarget } from "@/components/admin/admin-delete-modal";
import { cn } from "@/lib/utils";

export default function AdminPortalPage() {
  const [metrics, setMetrics] = useState<AdminMetrics | null>(null);
  const [applications, setApplications] = useState<any[]>([]);
  const [enquiries, setEnquiries] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [isPending, startTransition] = useTransition();

  // Review modal
  const [reviewModal, setReviewModal] = useState<{
    open: boolean;
    appId: string;
    applicantName: string;
    action: "APPROVE" | "REJECT" | "REQUEST_INFO";
  }>({ open: false, appId: "", applicantName: "", action: "APPROVE" });
  const [reviewReason, setReviewReason] = useState("");

  // Detail drawer / modal
  const [detailModal, setDetailModal] = useState<{
    open: boolean;
    app: any | null;
  }>({ open: false, app: null });
  const [newNote, setNewNote] = useState("");
  const [addingNote, setAddingNote] = useState(false);
  const [brandApproveTarget, setBrandApproveTarget] = useState<BrandApproveTarget | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);

  const loadData = useCallback(() => {
    setLoading(true);
    setAuthError(false);

    Promise.all([
      api.admin.getMetrics().catch((err) => {
        if (err?.status === 401 || err?.code === "UNAUTHENTICATED") setAuthError(true);
        return null;
      }),
      api.admin
        .listApplications({
          status: selectedStatus !== "ALL" ? selectedStatus : undefined,
          query: searchQuery.trim() || undefined,
        })
        .catch((err) => {
          if (err?.status === 401 || err?.code === "UNAUTHENTICATED") setAuthError(true);
          return { applications: [] };
        }),
      api.admin.getEnquiries().catch((err) => {
        if (err?.status === 401 || err?.code === "UNAUTHENTICATED") setAuthError(true);
        return [];
      }),
    ])
      .then(([metricsData, appsData, enquiriesData]) => {
        if (metricsData) setMetrics(metricsData);
        if (appsData?.applications) setApplications(appsData.applications);
        if (enquiriesData) setEnquiries(enquiriesData);
      })
      .finally(() => setLoading(false));
  }, [selectedStatus, searchQuery]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleWaitingRoomAction = (type: "PAUSE" | "RESUME" | "RELEASE_BATCH" | "SHUTDOWN") => {
    startTransition(async () => {
      try {
        await api.admin.waitingRoomAction({ type });
        loadData();
      } catch (err: any) {
        alert(err.message || "Failed to update waiting room state.");
      }
    });
  };

  const handleReviewSubmit = async () => {
    if (!reviewModal.appId) return;
    try {
      await api.admin.reviewApplication(reviewModal.appId, {
        action: reviewModal.action,
        notes: reviewReason,
        rejectionReason: reviewReason,
        message: reviewReason,
      });
      setReviewModal({ open: false, appId: "", applicantName: "", action: "APPROVE" });
      setReviewReason("");
      loadData();
    } catch (err: any) {
      alert(err.message || "Failed to update application.");
    }
  };

  const handleAddNote = async (applicationId: string) => {
    if (!newNote.trim()) return;
    setAddingNote(true);
    try {
      await api.admin.addNote(applicationId, newNote.trim());
      setNewNote("");
      const updated = await api.admin.getApplication(applicationId);
      if (updated) {
        setDetailModal({ open: true, app: updated });
      }
      loadData();
    } catch (err: any) {
      alert(err.message || "Failed to add note.");
    } finally {
      setAddingNote(false);
    }
  };

  const openBrandApproveModal = (enq: any) => {
    setBrandApproveTarget({
      id: enq.id,
      name: enq.businessName || enq.brandName || enq.companyName || "Brand Client",
      email: enq.email,
    });
  };

  const handleEnquiryStatus = async (enq: any, status: string) => {
    if (status === "CONVERTED") {
      openBrandApproveModal(enq);
      return;
    }
    try {
      await api.admin.updateEnquiryStatus(enq.id, status);
      loadData();
    } catch (err: any) {
      alert(err.message || "Failed to update enquiry.");
    }
  };

  if (authError) {
    return (
      <div className="flex flex-col justify-center items-center py-20 px-4">
        <div className="max-w-md w-full bg-[#131620] p-8 rounded-3xl border border-slate-800 shadow-2xl text-center space-y-4">
          <div className="size-14 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center mx-auto text-amber-400">
            <ShieldAlert className="size-7" />
          </div>
          <h2 className="text-xl font-bold text-white">Admin Sign In Required</h2>
          <p className="text-xs text-slate-400 leading-relaxed">
            You must be signed in with an administrator account to view and manage applications.
          </p>
          <div className="pt-2">
            <Link
              href="/login?redirect=/admin"
              className="inline-flex items-center justify-center w-full px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs shadow-md shadow-indigo-600/20 transition-colors"
            >
              Sign In to Admin Portal
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const isPaused = metrics?.queuePaused;

  return (
    <div className="space-y-8">
      {/* ── Key Metrics Cards ─────────────────────────────── */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <span className="flex size-2 rounded-full bg-indigo-400 animate-pulse" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">Live Telemetry & Platform Metrics</h2>
          </div>
          <button
            onClick={loadData}
            className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition-colors"
          >
            <RefreshCw className={cn("size-3.5", loading && "animate-spin")} /> Refresh
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
          <div className="bg-[#131620] p-4 rounded-2xl border border-slate-800 shadow-xl">
            <span className="text-[11px] font-medium text-slate-400">Total Applications</span>
            <div className="text-2xl font-black text-white mt-1">{loading ? "—" : metrics?.totalApplications ?? 0}</div>
          </div>

          <div className="bg-[#131620] p-4 rounded-2xl border border-slate-800 shadow-xl">
            <span className="text-[11px] font-medium text-slate-400">Approved Creators</span>
            <div className="text-2xl font-black text-emerald-400 mt-1">{loading ? "—" : metrics?.approvedCreators ?? 0}</div>
          </div>

          <div className="bg-[#131620] p-4 rounded-2xl border border-slate-800 shadow-xl">
            <span className="text-[11px] font-medium text-slate-400">Pending Review</span>
            <div className="text-2xl font-black text-amber-400 mt-1">{loading ? "—" : metrics?.pendingApprovals ?? 0}</div>
          </div>

          <div className="bg-[#131620] p-4 rounded-2xl border border-slate-800 shadow-xl">
            <span className="text-[11px] font-medium text-slate-400">Waiting Queue</span>
            <div className="text-2xl font-black text-indigo-400 mt-1">{loading ? "—" : metrics?.queueDepth ?? 0}</div>
          </div>

          <div className="bg-[#131620] p-4 rounded-2xl border border-slate-800 shadow-xl">
            <span className="text-[11px] font-medium text-slate-400">Brand Enquiries</span>
            <div className="text-2xl font-black text-violet-400 mt-1">{loading ? "—" : metrics?.totalBrandEnquiries ?? 0}</div>
          </div>

          <div className="bg-[#131620] p-4 rounded-2xl border border-slate-800 shadow-xl">
            <span className="text-[11px] font-medium text-slate-400">DB Latency</span>
            <div className="text-2xl font-black text-cyan-400 mt-1 font-mono">
              {metrics?.systemHealth?.databaseLatencyMs ?? "< 5ms"}
            </div>
          </div>
        </div>
      </div>

      {/* ── Virtual Waiting Room Controls ─────── */}
      <div className="bg-[#131620] rounded-2xl border border-slate-800 p-6 sm:p-8 shadow-xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="flex size-7 items-center justify-center rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                <Activity className="size-4" />
              </span>
              <h2 className="text-base font-bold text-white">
                Virtual Waiting Room & Registration Gate
              </h2>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Safely throttle registration bursts to prevent database saturation and maintain zero downtime.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {metrics?.waitingRoom?.isPaused ? (
              <button
                type="button"
                onClick={() => handleWaitingRoomAction("RESUME")}
                disabled={isPending}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs shadow-md shadow-emerald-600/20 transition-colors"
              >
                <PlayCircle className="size-4" /> Resume Registrations
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleWaitingRoomAction("PAUSE")}
                disabled={isPending}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-semibold text-xs shadow-md shadow-amber-600/20 transition-colors"
              >
                <PauseCircle className="size-4" /> Pause Registrations
              </button>
            )}

            <button
              type="button"
              onClick={() => handleWaitingRoomAction("RELEASE_BATCH")}
              disabled={isPending || (metrics?.queueDepth || 0) === 0}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs shadow-md shadow-indigo-600/20 disabled:opacity-40 transition-colors"
            >
              <RotateCcw className="size-4" /> Release Next Batch (10)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-slate-800 text-xs">
          <div className="p-3.5 rounded-xl bg-[#171a26] border border-slate-800/80">
            <span className="text-slate-400 font-medium">Gateway State:</span>
            <div className="font-bold text-white mt-1">
              {metrics?.waitingRoom?.isPaused ? (
                <span className="text-amber-400">⏸ REGISTRATIONS PAUSED</span>
              ) : (
                <span className="text-emerald-400">▶ AUTO-THROTTLING ACTIVE (OPEN)</span>
              )}
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-[#171a26] border border-slate-800/80">
            <span className="text-slate-400 font-medium">Max Concurrent Sessions:</span>
            <div className="font-bold text-white mt-1 font-mono">{metrics?.waitingRoom?.maxConcurrentSessions || 50}</div>
          </div>
          <div className="p-3.5 rounded-xl bg-[#171a26] border border-slate-800/80">
            <span className="text-slate-400 font-medium">Queue Batch Size:</span>
            <div className="font-bold text-white mt-1 font-mono">{metrics?.waitingRoom?.queueBatchSize || 5} creators</div>
          </div>
        </div>
      </div>

      {/* ── Creator Application Moderation Table ─────────── */}
      <div className="bg-[#131620] rounded-2xl border border-slate-800 p-6 sm:p-8 shadow-xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="flex size-7 items-center justify-center rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
                <Users className="size-4" />
              </span>
              <h2 className="text-base font-bold text-white">Creator Application Moderation</h2>
            </div>
            <p className="text-xs text-slate-400 mt-1">Inspect, review Instagram portfolios, and approve creators.</p>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-64">
              <Search className="size-3.5 absolute left-3 top-2.5 text-slate-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by name, ref, email…"
                className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-700 bg-[#171a26] text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
          {["ALL", "SUBMITTED", "UNDER_REVIEW", "INFO_REQUESTED", "APPROVED", "REJECTED"].map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setSelectedStatus(status)}
              className={cn(
                "px-3 py-1.5 rounded-xl font-medium whitespace-nowrap transition-all duration-150",
                selectedStatus === status
                  ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/30"
                  : "bg-[#171a26] text-slate-400 hover:text-white border border-slate-800"
              )}
            >
              {status.replace("_", " ")}
            </button>
          ))}
        </div>

        {/* Table */}
        <div className="rounded-xl border border-slate-800 overflow-hidden shadow-md">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-800 bg-[#161926] text-slate-400 uppercase tracking-wider font-semibold">
                <tr>
                  <th className="px-4 py-3">Applicant</th>
                  <th className="px-4 py-3">Reference</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Submitted</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-300">
                {applications.length > 0 ? (
                  applications.map((app) => (
                    <tr key={app.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="px-4 py-3.5">
                        <div className="font-semibold text-white">{app.fullName}</div>
                        <div className="text-[11px] text-slate-400">{app.user?.email || app.emailSnapshot}</div>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="font-mono text-indigo-300 bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20">
                          {app.applicationReference || app.reference}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">{app.primaryCategory || "General"}</td>
                      <td className="px-4 py-3.5 text-slate-400">{app.city || "Chhattisgarh"}</td>
                      <td className="px-4 py-3.5">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase border",
                            app.registrationState === "APPROVED" || app.status === "APPROVED"
                              ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                              : app.registrationState === "REJECTED" || app.status === "REJECTED"
                              ? "bg-rose-500/10 text-rose-400 border-rose-500/20"
                              : "bg-amber-500/10 text-amber-400 border-amber-500/20"
                          )}
                        >
                          {(app.registrationState || app.status).replace("_", " ")}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-slate-400">
                        {app.submittedAt ? new Date(app.submittedAt).toLocaleDateString() : "—"}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setDetailModal({ open: true, app })}
                            className="px-3 py-1 rounded-lg bg-indigo-600/20 border border-indigo-500/30 text-indigo-300 hover:bg-indigo-600 hover:text-white font-semibold text-xs transition-colors"
                          >
                            Review →
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setDeleteTarget({
                                kind: "creator",
                                id: app.id,
                                name: app.fullName || "Creator",
                                email: app.user?.email || app.emailSnapshot || "",
                              })
                            }
                            className="px-2.5 py-1 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-400 hover:bg-rose-500/20 font-semibold text-xs transition-colors cursor-pointer"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={7} className="px-4 py-12 text-center text-slate-500">
                      {loading ? "Loading applications…" : "No applications found for the selected filter."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* ── Brand Enquiries Moderation Feed ───────────────── */}
      <div className="bg-[#131620] rounded-2xl border border-slate-800 p-6 sm:p-8 shadow-xl space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="flex size-7 items-center justify-center rounded-lg bg-violet-500/10 border border-violet-500/20 text-violet-400">
                <Briefcase className="size-4" />
              </span>
              <h2 className="text-base font-bold text-white">Brand Inquiries & Leads</h2>
            </div>
            <p className="text-xs text-slate-400 mt-1">Review sponsorship and creator collaboration requests.</p>
          </div>
          <span className="text-xs text-slate-400 font-bold bg-[#171a26] border border-slate-800 px-3 py-1.5 rounded-xl">
            {enquiries.length} total
          </span>
        </div>

        <div className="space-y-3">
          {enquiries.length > 0 ? (
            enquiries.map((enq) => (
              <div
                key={enq.id}
                className="p-4 rounded-xl border border-slate-800 bg-[#171a26] hover:border-slate-700 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-white text-sm">
                      {enq.businessName || enq.brandName || enq.companyName || "Brand Client"}
                    </span>
                    {enq.contactPerson && (
                      <span className="text-[11px] text-slate-300">· {enq.contactPerson}</span>
                    )}
                    <span className="text-[11px] text-slate-400">({enq.email})</span>
                    {enq.budgetRange && (
                      <span className="text-[10px] rounded bg-slate-800 px-2 py-0.5 text-slate-300">
                        {enq.budgetRange}
                      </span>
                    )}
                  </div>
                  {enq.message && <p className="text-xs text-slate-300 mt-1 line-clamp-2">{enq.message}</p>}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <select
                    value={enq.status}
                    onChange={(e) => handleEnquiryStatus(enq, e.target.value)}
                    className="text-xs rounded-xl bg-[#12141c] border border-slate-700 px-3 py-1.5 text-white font-semibold focus:outline-none"
                  >
                    <option value="NEW">New</option>
                    <option value="IN_REVIEW">In Review</option>
                    <option value="CONTACTED">Contacted</option>
                    <option value="CONVERTED">Converted</option>
                    <option value="CLOSED">Closed</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => openBrandApproveModal(enq)}
                    className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-bold text-emerald-400 hover:bg-emerald-500/20 transition-colors cursor-pointer"
                  >
                    {enq.status === "CONVERTED" ? "Create / Resend Account" : "Approve & Create Account"}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setDeleteTarget({
                        kind: "brand",
                        id: enq.id,
                        name: enq.businessName || enq.brandName || enq.companyName || "Brand",
                        email: enq.email || "",
                      })
                    }
                    className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-bold text-rose-400 hover:bg-rose-500/20 transition-colors cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-12 text-slate-500 text-xs">
              {loading ? "Loading enquiries…" : "No brand enquiries received yet."}
            </div>
          )}
        </div>
      </div>

      {/* ── Detail Modal ────────────────────────────────────── */}
      {detailModal.open && detailModal.app && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#161824] rounded-3xl max-w-2xl w-full p-6 sm:p-8 border border-slate-700 shadow-2xl max-h-[90vh] overflow-y-auto space-y-6 text-slate-200">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div>
                <h3 className="text-lg font-bold text-white">{detailModal.app.fullName}</h3>
                <span className="text-xs text-indigo-400 font-mono">
                  {detailModal.app.reference || detailModal.app.applicationReference}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setDetailModal({ open: false, app: null })}
                className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white"
              >
                <X className="size-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="bg-[#12141c] p-3 rounded-xl border border-slate-800">
                <span className="text-slate-400">Email:</span>
                <div className="font-semibold text-white mt-0.5">{detailModal.app.user?.email || detailModal.app.emailSnapshot}</div>
              </div>
              <div className="bg-[#12141c] p-3 rounded-xl border border-slate-800">
                <span className="text-slate-400">Location:</span>
                <div className="font-semibold text-white mt-0.5">{detailModal.app.city || "Chhattisgarh"}</div>
              </div>
              <div className="bg-[#12141c] p-3 rounded-xl border border-slate-800">
                <span className="text-slate-400">Category:</span>
                <div className="font-semibold text-white mt-0.5">{detailModal.app.primaryCategory}</div>
              </div>
              <div className="bg-[#12141c] p-3 rounded-xl border border-slate-800">
                <span className="text-slate-400">Current Status:</span>
                <div className="font-semibold text-indigo-400 mt-0.5">{detailModal.app.registrationState || detailModal.app.status}</div>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="pt-4 border-t border-slate-800 flex flex-wrap gap-2 justify-end">
              <button
                type="button"
                onClick={() =>
                  setReviewModal({
                    open: true,
                    appId: detailModal.app.id,
                    applicantName: detailModal.app.fullName,
                    action: "REQUEST_INFO",
                  })
                }
                className="px-4 py-2 rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20 font-semibold text-xs"
              >
                Request Info
              </button>
              <button
                type="button"
                onClick={() =>
                  setReviewModal({
                    open: true,
                    appId: detailModal.app.id,
                    applicantName: detailModal.app.fullName,
                    action: "REJECT",
                  })
                }
                className="px-4 py-2 rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 font-semibold text-xs"
              >
                Reject Application
              </button>
              <button
                type="button"
                onClick={() =>
                  setReviewModal({
                    open: true,
                    appId: detailModal.app.id,
                    applicantName: detailModal.app.fullName,
                    action: "APPROVE",
                  })
                }
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs shadow-md shadow-emerald-600/20"
              >
                Approve & Activate
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Review Modal ────────────────────────────────────── */}
      {reviewModal.open && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#161824] rounded-3xl max-w-md w-full p-6 sm:p-8 border border-slate-700 shadow-2xl space-y-4 text-slate-200">
            <h3 className="text-lg font-bold text-white">
              {reviewModal.action === "REQUEST_INFO" ? "Request Additional Info" : `${reviewModal.action} Application`}: {reviewModal.applicantName}
            </h3>

            {reviewModal.action === "APPROVE" ? (
              <p className="text-xs text-slate-400 leading-relaxed">
                Approving this application will activate the creator&apos;s account, grant creator dashboard access, and record this decision in the audit log.
              </p>
            ) : (
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  {reviewModal.action === "REQUEST_INFO" ? "Message for Applicant *" : "Reason / Notes for Rejection *"}
                </label>
                <textarea
                  required
                  rows={3}
                  value={reviewReason}
                  onChange={(e) => setReviewReason(e.target.value)}
                  placeholder={
                    reviewModal.action === "REQUEST_INFO"
                      ? "Explain what additional documentation or portfolio link is needed…"
                      : "Explain reason for rejection…"
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-700 bg-[#12141c] text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                />
              </div>
            )}

            <div className="pt-3 flex gap-3 justify-end">
              <button
                type="button"
                onClick={() => setReviewModal({ open: false, appId: "", applicantName: "", action: "APPROVE" })}
                className="px-4 py-2 rounded-xl border border-slate-700 text-xs font-semibold text-slate-300 hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleReviewSubmit}
                className={cn(
                  "px-5 py-2 rounded-xl text-white text-xs font-semibold shadow-md",
                  reviewModal.action === "APPROVE"
                    ? "bg-emerald-600 hover:bg-emerald-500 shadow-emerald-600/20"
                    : reviewModal.action === "REQUEST_INFO"
                    ? "bg-amber-600 hover:bg-amber-500 shadow-amber-600/20"
                    : "bg-rose-600 hover:bg-rose-500 shadow-rose-600/20"
                )}
              >
                Confirm {reviewModal.action === "REQUEST_INFO" ? "Request" : reviewModal.action}
              </button>
            </div>
          </div>
        </div>
      )}
      <BrandApproveModal
        target={brandApproveTarget}
        onClose={() => setBrandApproveTarget(null)}
        onSuccess={loadData}
      />

      <AdminDeleteModal
        target={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onSuccess={loadData}
      />
    </div>
  );
}
