"use client";

import React, { useEffect, useState } from "react";
import {
  Megaphone,
  ImagePlus,
  Trash2,
  Save,
  Loader2,
  CheckCircle2,
  AlertCircle,
  KeyRound,
} from "lucide-react";
import { uploadImageWithPublicId } from "@/lib/cloudinary";
import {
  createCelebrationPoster,
  deleteCelebrationPoster,
  fetchSiteData,
  saveAnnouncement,
} from "@/services/adminService";
import { CelebrationPoster } from "@/types/catalog";

export default function AdminSiteSettings() {
  const [text, setText] = useState("");
  const [enabled, setEnabled] = useState(false);
  const [posters, setPosters] = useState<CelebrationPoster[]>([]);
  const [posterTitle, setPosterTitle] = useState("");

  const [loading, setLoading] = useState(true);
  const [savingMsg, setSavingMsg] = useState(false);
  const [uploadingPoster, setUploadingPoster] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [changingPass, setChangingPass] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    fetchSiteData()
      .then((data) => {
        setText(data.announcement.text);
        setEnabled(data.announcement.enabled);
        setPosters(data.posters);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleSaveAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingMsg(true);
    setSuccess("");
    setError("");
    try {
      const saved = await saveAnnouncement({ text: text.trim(), enabled });
      setText(saved.text);
      setEnabled(saved.enabled);
      window.dispatchEvent(new Event("rk-site-updated"));
      setSuccess("Running announcement saved! It is now live on all pages.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to save announcement."
      );
    } finally {
      setSavingMsg(false);
    }
  };

  const handleUploadPoster = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingPoster(true);
    setSuccess("");
    setError("");
    try {
      const { url, publicId } = await uploadImageWithPublicId(file, "banners");
      const created = await createCelebrationPoster({
        imageUrl: url,
        publicId,
        title: posterTitle.trim(),
      });
      setPosters((prev) => [created, ...prev]);
      setPosterTitle("");
      window.dispatchEvent(new Event("rk-site-updated"));
      setSuccess("Celebration poster uploaded and displayed at the top of the site.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to upload poster.");
    } finally {
      setUploadingPoster(false);
      e.target.value = "";
    }
  };

  const handleDeletePoster = async (poster: CelebrationPoster) => {
    const ok = window.confirm(
      `Delete this celebration poster from both Neon DB and Cloudinary permanently?`
    );
    if (!ok) return;

    setDeletingId(poster.id);
    setSuccess("");
    setError("");
    try {
      await deleteCelebrationPoster(poster.id);
      setPosters((prev) => prev.filter((p) => p.id !== poster.id));
      window.dispatchEvent(new Event("rk-site-updated"));
      setSuccess("Poster deleted permanently from Neon DB and Cloudinary.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete poster.");
    } finally {
      setDeletingId(null);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuccess("");
    setError("");

    if (newPassword.length < 8) {
      setError("New password must be at least 8 characters long.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("New password and confirm password do not match.");
      return;
    }

    setChangingPass(true);
    try {
      const res = await fetch("/api/admin/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ oldPassword, newPassword }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        message?: string;
        error?: string;
      };
      if (!res.ok) {
        setError(data.error || "Failed to update password.");
        return;
      }
      setOldPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setSuccess(data.message || "Admin password updated successfully.");
    } catch {
      setError("Unable to change password right now.");
    } finally {
      setChangingPass(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-zinc-200 p-8 text-center text-sm text-zinc-500">
        Loading site settings...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {success && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{success}</span>
        </div>
      )}
      {error && (
        <div className="p-3 rounded-xl bg-brand-red-light border border-red-200 text-brand-red text-xs font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* 1. Running Announcement Ticker Control */}
      <form
        onSubmit={handleSaveAnnouncement}
        className="bg-white rounded-2xl border border-zinc-200 p-5 sm:p-6 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-brand-red-light text-brand-red flex items-center justify-center shrink-0">
              <Megaphone className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-brand-ink">
                Running Announcement Ticker
              </h2>
              <p className="text-xs text-zinc-500">
                Scrolls continuously right-to-left at the bottom of every page.
              </p>
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-bold text-brand-ink cursor-pointer">
            <input
              type="checkbox"
              checked={enabled}
              onChange={(e) => setEnabled(e.target.checked)}
              className="w-4 h-4 accent-brand-red rounded"
            />
            Show Ticker Live
          </label>
        </div>

        <textarea
          rows={2}
          maxLength={320}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="e.g. Festival New Lots Arrived! Special dispatch open Sunday 10 AM – 4 PM. Call 8247431170 for urgent orders."
          className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-zinc-200 focus:outline-none focus:border-brand-red"
        />

        <div className="flex items-center justify-between gap-3">
          <span className="text-[11px] text-zinc-400">
            {text.length}/320 characters
          </span>
          <button
            type="submit"
            disabled={savingMsg}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-red hover:bg-brand-red-dark disabled:opacity-60 text-white text-xs font-bold shadow-sm"
          >
            {savingMsg ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Save className="w-3.5 h-3.5" />
            )}
            {savingMsg ? "Saving..." : "Save Announcement"}
          </button>
        </div>
      </form>

      {/* 2. Top Celebration Poster Manager */}
      <div className="bg-white rounded-2xl border border-zinc-200 p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-brand-red-light text-brand-red flex items-center justify-center shrink-0">
              <ImagePlus className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-brand-ink">
                Celebration Poster Banner
              </h2>
              <p className="text-xs text-zinc-500">
                Displayed at the top of the home catalog until deleted (deletes from both Neon DB &amp; Cloudinary).
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            maxLength={160}
            value={posterTitle}
            onChange={(e) => setPosterTitle(e.target.value)}
            placeholder="Optional caption (e.g. Pongal Greetings 2027)"
            className="flex-1 px-3.5 py-2.5 text-sm rounded-xl border border-zinc-200 focus:outline-none focus:border-brand-red"
          />
          <label
            className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-brand-ink hover:bg-black text-white text-xs font-bold shadow-sm shrink-0 ${
              uploadingPoster ? "opacity-60 cursor-wait" : "cursor-pointer"
            }`}
          >
            {uploadingPoster ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Uploading...
              </>
            ) : (
              <>
                <ImagePlus className="w-3.5 h-3.5" />
                Upload Celebration Poster
              </>
            )}
            <input
              type="file"
              accept="image/*"
              disabled={uploadingPoster}
              onChange={handleUploadPoster}
              className="hidden"
            />
          </label>
        </div>

        {posters.length === 0 ? (
          <div className="p-8 rounded-xl border border-dashed border-zinc-300 bg-zinc-50 text-center text-xs text-zinc-500">
            No celebration posters active right now. The top banner stays hidden automatically.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {posters.map((poster) => (
              <div
                key={poster.id}
                className="rounded-xl border border-zinc-200 overflow-hidden bg-zinc-50 flex flex-col"
              >
                <div className="aspect-[16/9] bg-white flex items-center justify-center overflow-hidden">
                  <img
                    src={poster.imageUrl}
                    alt={poster.title || "Celebration poster"}
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="px-3.5 py-2.5 flex items-center justify-between gap-2 border-t border-zinc-200 bg-white">
                  <span className="text-xs font-bold text-brand-ink truncate">
                    {poster.title || "Celebration Poster"}
                  </span>
                  <button
                    type="button"
                    disabled={deletingId === poster.id}
                    onClick={() => handleDeletePoster(poster)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-200 bg-brand-red-light text-brand-red hover:bg-brand-red hover:text-white text-[11px] font-bold transition-colors disabled:opacity-50 shrink-0"
                  >
                    {deletingId === poster.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="w-3.5 h-3.5" />
                    )}
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 3. Change Admin Password (Hashed in Neon DB) */}
      <form
        onSubmit={handleChangePassword}
        className="bg-white rounded-2xl border border-zinc-200 p-5 sm:p-6 space-y-4"
      >
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-brand-red-light text-brand-red flex items-center justify-center shrink-0">
            <KeyRound className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-brand-ink">
              Change Admin Password
            </h2>
            <p className="text-xs text-zinc-500">
              Stored securely as a salted scrypt hash in Neon PostgreSQL.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="password"
            required
            value={oldPassword}
            onChange={(e) => setOldPassword(e.target.value)}
            placeholder="Current Password"
            className="px-3.5 py-2.5 text-sm rounded-xl border border-zinc-200 focus:outline-none focus:border-brand-red"
          />
          <input
            type="password"
            required
            minLength={8}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="New Password (min 8 chars)"
            className="px-3.5 py-2.5 text-sm rounded-xl border border-zinc-200 focus:outline-none focus:border-brand-red"
          />
          <input
            type="password"
            required
            minLength={8}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Confirm New Password"
            className="px-3.5 py-2.5 text-sm rounded-xl border border-zinc-200 focus:outline-none focus:border-brand-red"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={changingPass}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-ink hover:bg-black disabled:opacity-60 text-white text-xs font-bold shadow-sm"
          >
            {changingPass ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <KeyRound className="w-3.5 h-3.5" />
            )}
            {changingPass ? "Updating..." : "Update Password"}
          </button>
        </div>
      </form>
    </div>
  );
}
