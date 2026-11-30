"use client";
export const dynamic = "force-dynamic";

import { useEffect, useState, useCallback } from "react";
import { api } from "@/lib/api";
import { BrandApproveModal, type BrandApproveTarget } from "@/components/admin/brand-approve-modal";
import { AdminDeleteModal, type DeleteTarget } from "@/components/admin/admin-delete-modal";
import { RefreshCw, MessageSquare, AlertTriangle, Mail, Building2, Calendar, UserPlus, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";

const STATUS_OPTIONS = ["NEW", "IN_REVIEW", "CONTACTED", "CONVERTED", "CLOSED"];

export default function EnquiriesPage() {
  const [enquiries, setEnquiries] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState(false);
  const [approveTarget, setApproveTarget] = useState<BrandApproveTarget | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    api.admin.getEnquiries()
      .then(setEnquiries)
      .catch((err) => {
        if (err?.status === 401) setAuthError(true);
        setEnquiries([]);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  const openApproveModal = (enq: any) => {
    setApproveTarget({
      id: enq.id,
      name: enq.businessName || enq.brandName || enq.companyName || "Brand Client",
      email: enq.email,
    });
  };

  const handleStatus = async (enq: any, status: string) => {
    if (status === "CONVERTED") {
      openApproveModal(enq);
      return;
    }
    try {
      await api.admin.updateEnquiryStatus(enq.id, status);
      load();
    } catch (err: any) {
      alert(err.message || "Failed to update enquiry.");
    }
  };

  if (authError) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center rounded-2xl border border-slate-800 bg-[#131620] p-8">
        <AlertTriangle className="size-10 text-amber-400 mb-3" />
        <h2 className="text-lg font-bold text-white mb-1">Admin Access Required</h2>
        <p className="text-slate-400 text-sm">Please sign in as an administrator.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-[#131620] p-6 shadow-xl">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="flex size-7 items-center justify-center rounded-lg bg-violet-500/10 border border-violet-500/20 text-violet-400">
              <MessageSquare className="size-4" />
            </span>
            <h1 className="text-xl font-bold tracking-tight text-white">Brand & Campaign Enquiries</h1>
          </div>
          <p className="text-sm text-slate-400">Review partnership requests from brands seeking creators</p>
        </div>
        <button
          onClick={load}
          className="flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/80 px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700 hover:text-white transition-all shadow-sm"
        >
          <RefreshCw className={cn("size-3.5", loading && "animate-spin")} /> Refresh
        </button>
      </div>

      {/* Enquiries Grid */}
      <div className="grid grid-cols-1 gap-4">
        {loading ? (
          [...Array(4)].map((_, i) => (
            <div key={i} className="rounded-2xl border border-slate-800 bg-[#131620] p-6 animate-pulse h-28" />
          ))
        ) : enquiries.length > 0 ? (
          enquiries.map((enq) => (
            <div
              key={enq.id}
              className="rounded-2xl border border-slate-800 bg-[#131620] p-6 hover:border-slate-700/80 transition-all shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-6"
            >
              <div className="space-y-2 flex-1">
                <div className="flex items-center gap-3">
                  <div className="flex size-9 items-center justify-center rounded-xl bg-violet-500/10 border border-violet-500/20 text-violet-400">
                    <Building2 className="size-4.5" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-bold text-white text-base">
                        {enq.businessName || enq.brandName || enq.companyName || "Brand Client"}
                      </h3>
                      {enq.reference && (
                        <span className="font-mono text-[11px] text-indigo-300 bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20">
                          {enq.reference}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 mt-0.5">
                      {enq.contactPerson && <span className="text-slate-300 font-medium">{enq.contactPerson} ·</span>}
                      <Mail className="size-3 text-slate-500" />
                      <span>{enq.email || "No email"}</span>
                      {enq.phone && <span className="text-slate-500">· {enq.phone}</span>}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 text-[11px] text-slate-300">
                  {enq.industry && (
                    <span className="rounded-lg bg-[#171a26] border border-slate-800 px-2.5 py-1">
                      Industry: {enq.industry}
                    </span>
                  )}
                  {enq.locationLabel && (
                    <span className="rounded-lg bg-[#171a26] border border-slate-800 px-2.5 py-1">
                      City: {enq.locationLabel}
                    </span>
                  )}
                  {enq.collaborationType && (
                    <span className="rounded-lg bg-[#171a26] border border-slate-800 px-2.5 py-1">
                      Creators: {enq.collaborationType}
                    </span>
                  )}
                  {enq.budgetRange && (
                    <span className="rounded-lg bg-[#171a26] border border-slate-800 px-2.5 py-1">
                      Budget: {enq.budgetRange}
                    </span>
                  )}
                  {enq.websiteUrl && (
                    <span className="rounded-lg bg-[#171a26] border border-slate-800 px-2.5 py-1">
                      Web/IG: {enq.websiteUrl}
                    </span>
                  )}
                </div>

                {enq.message && (
                  <div className="rounded-xl bg-[#171a26] border border-slate-800/60 p-3.5 text-xs text-slate-300 leading-relaxed whitespace-pre-line">
                    {enq.message}
                  </div>
                )}

                <div className="flex items-center gap-2 text-[11px] text-slate-500">
                  <Calendar className="size-3 text-slate-600" />
                  <span>Received {enq.createdAt ? new Date(enq.createdAt).toLocaleString() : "Recently"}</span>
                </div>
              </div>

              {/* Status Action */}
              <div className="flex md:flex-col items-center md:items-end justify-between gap-3 border-t md:border-t-0 border-slate-800/80 pt-4 md:pt-0">
                <span
                  className={cn(
                    "rounded-full px-3 py-1 text-[11px] font-bold tracking-wider uppercase border",
                    enq.status === "NEW" ? "bg-blue-500/10 text-blue-400 border-blue-500/20" :
                    enq.status === "CONVERTED" ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" :
                    enq.status === "CLOSED" ? "bg-slate-800 text-slate-400 border-slate-700" :
                    "bg-amber-500/10 text-amber-400 border-amber-500/20"
                  )}
                >
                  {enq.status || "NEW"}
                </span>

                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-400 hidden md:inline">Change State:</span>
                    <select
                    value={enq.status || "NEW"}
                    onChange={(e) => handleStatus(enq, e.target.value)}
                    className="rounded-xl bg-[#1b1f2e] border border-slate-700 text-xs font-semibold text-white px-3 py-1.5 focus:border-indigo-500 focus:outline-none shadow-sm cursor-pointer"
                  >
                    {STATUS_OPTIONS.map((s) => (
                      <option key={s} value={s} className="bg-[#131620]">
                        {s.replace("_", " ")}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => openApproveModal(enq)}
                    className="flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 hover:border-emerald-500/50 px-3 py-1.5 text-xs font-bold transition-all shadow-sm cursor-pointer"
                  >
                    <UserPlus className="size-3.5" />
                    {enq.status === "CONVERTED"
                      ? "Create / Resend Account"
                      : "Approve & Create Account"}
                  </button>
                  <button
                    onClick={() =>
                      setDeleteTarget({
                        kind: "brand",
                        id: enq.id,
                        name: enq.businessName || enq.brandName || enq.companyName || "Brand Client",
                        email: enq.email || "",
                      })
                    }
                    className="flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 px-3 py-1.5 text-xs font-bold transition-all shadow-sm cursor-pointer"
                  >
                    <Trash2 className="size-3.5" />
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="rounded-2xl border border-slate-800 bg-[#131620] py-20 text-center">
            <MessageSquare className="size-12 text-slate-700 mx-auto mb-3" />
            <h3 className="text-base font-semibold text-white">No Enquiries Yet</h3>
            <p className="text-xs text-slate-500 mt-1">Incoming brand leads will be cataloged and manageable right here.</p>
          </div>
        )}
      </div>
      <BrandApproveModal
        target={approveTarget}
        onClose={() => setApproveTarget(null)}
        onSuccess={load}
      />

      <AdminDeleteModal
        target={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onSuccess={load}
      />
    </div>
  );
}
