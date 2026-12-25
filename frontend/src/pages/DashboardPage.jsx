import { useState, useEffect } from 'react';
import {
  Send, Save, CalendarClock, CheckCircle2, Clock, AlertCircle,
  RefreshCw, LogOut, Sparkles, ImagePlus, X, Trash2, Link2, Unlink, BarChart3, Wand2, Eye
} from 'lucide-react';
import api from '../api/client';

const PLATFORMS = [
  { id: 'instagram', label: 'Instagram', placeholder: 'Write an engaging Instagram caption with hashtags...', defaultHandle: '@beinguniquelevel' },
  { id: 'twitter', label: 'X (Twitter)', placeholder: 'Short, punchy tweet under 280 characters...', defaultHandle: '@onepost_hq' },
  { id: 'youtube', label: 'YouTube', placeholder: 'Video title & description for YouTube...', defaultHandle: 'being unique level' },
  { id: 'facebook', label: 'Facebook', placeholder: 'Share an update with your Facebook audience...', defaultHandle: 'OnePost Official' },
];

export default function DashboardPage({ onLogout }) {
  const [title, setTitle] = useState('');
  const [scheduledAt, setScheduledAt] = useState('');
  const [selectedPlatforms, setSelectedPlatforms] = useState(['instagram', 'twitter']);
  const [captions, setCaptions] = useState({ instagram: '', twitter: '', youtube: '', facebook: '' });
  const [mediaFile, setMediaFile] = useState(null);
  const [mediaPreview, setMediaPreview] = useState('');
  const [posts, setPosts] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [generatingAi, setGeneratingAi] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [previewPlatform, setPreviewPlatform] = useState('instagram');
  const [publishingId, setPublishingId] = useState(null);
  const [error, setError] = useState('');

  const fetchDashboardData = async () => {
    try {
      const [postsRes, accRes] = await Promise.all([
        api.get('/posts/'),
        api.get('/accounts/'),
      ]);
      setPosts(postsRes.data.slice().reverse());
      setAccounts(accRes.data);
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
    }
  };

  useEffect(() => {
    fetchDashboardData();
    const interval = setInterval(fetchDashboardData, 10000);
    return () => clearInterval(interval);
  }, []);

  const handleGenerateAiCaptions = async () => {
    setError('');
    if (!title.trim()) {
      setError('Enter a Campaign / Post Title first so the AI knows what to write about.');
      return;
    }
    setGeneratingAi(true);
    try {
      const res = await api.post('/ai/generate-captions', { topic: title });
      setCaptions({
        instagram: res.data.instagram,
        twitter: res.data.twitter,
        youtube: res.data.youtube,
        facebook: res.data.facebook,
      });
    } catch (err) {
      setError('Failed to generate AI captions.');
    } finally {
      setGeneratingAi(false);
    }
  };

  const handleToggleAccount = async (platformObj) => {
    const existing = accounts.find((a) => a.platform === platformObj.id);
    try {
      if (existing) {
        await api.delete(`/accounts/${platformObj.id}`);
      } else {
        const handle = prompt(`Enter your ${platformObj.label} handle or channel name:`, platformObj.defaultHandle);
        if (!handle) return;
        await api.post('/accounts/connect', { platform: platformObj.id, account_handle: handle });
      }
      await fetchDashboardData();
    } catch (err) {
      setError('Could not update social account connection.');
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setMediaFile(file);
    setMediaPreview(URL.createObjectURL(file));
  };

  const clearMedia = () => {
    setMediaFile(null);
    setMediaPreview('');
  };

  const togglePlatform = (platformId) => {
    setSelectedPlatforms((prev) =>
      prev.includes(platformId) ? prev.filter((id) => id !== platformId) : [...prev, platformId]
    );
  };

  const applyBaseCaptionToAll = (baseText) => {
    setCaptions({
      instagram: baseText,
      twitter: baseText.slice(0, 280),
      youtube: baseText,
      facebook: baseText,
    });
  };

  const handleCreatePost = async (mode = 'now') => {
    setError('');
    if (selectedPlatforms.length === 0) {
      setError('Select at least one target platform.');
      return;
    }
    if (mode === 'schedule' && !scheduledAt) {
      setError('Pick a future date and time to schedule this post.');
      return;
    }

    setSubmitting(true);
    try {
      let uploadedMediaId = null;

      if (mediaFile) {
        const formData = new FormData();
        formData.append('file', mediaFile);
        const uploadRes = await api.post('/media/upload', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        uploadedMediaId = uploadRes.data.id;
      }

      const targets = selectedPlatforms.map((platform) => ({
        platform,
        caption: captions[platform] || title || 'Shared via OnePost',
      }));

      const payload = {
        title: title || 'Untitled Post',
        media_id: uploadedMediaId,
        targets,
      };

      if (mode === 'schedule' && scheduledAt) {
        payload.scheduled_at = new Date(scheduledAt).toISOString();
      }

      const createRes = await api.post('/posts/', payload);

      if (mode === 'now') {
        await api.post(`/posts/${createRes.data.id}/publish`);
      }

      setTitle('');
      setScheduledAt('');
      setCaptions({ instagram: '', twitter: '', youtube: '', facebook: '' });
      clearMedia();
      await fetchDashboardData();
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to create post. Check backend connection.');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePublishDraft = async (postId) => {
    setPublishingId(postId);
    try {
      await api.post(`/posts/${postId}/publish`);
      await fetchDashboardData();
    } catch (err) {
      setError(err.response?.data?.detail || 'Publishing failed.');
    } finally {
      setPublishingId(null);
    }
  };

  const handleDeletePost = async (postId) => {
    try {
      await api.delete(`/posts/${postId}`);
      await fetchDashboardData();
    } catch (err) {
      setError('Failed to delete post.');
    }
  };

  const totalPosts = posts.length;
  const allTargets = posts.flatMap((p) => p.targets || []);
  const publishedTargets = allTargets.filter((t) => t.status === 'published').length;
  const scheduledPosts = posts.filter((p) => p.status === 'scheduled').length;
  const successRate = allTargets.length > 0 ? Math.round((publishedTargets / allTargets.length) * 100) : 100;

  const statusBadge = (status) => {
    switch (status) {
      case 'published':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
            <CheckCircle2 className="w-3.5 h-3.5" /> Published
          </span>
        );
      case 'scheduled':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
            <CalendarClock className="w-3.5 h-3.5" /> Scheduled
          </span>
        );
      case 'partially_published':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-500/15 text-amber-400 border border-amber-500/30">
            <AlertCircle className="w-3.5 h-3.5" /> Partial
          </span>
        );
      case 'failed':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-500/15 text-red-400 border border-red-500/30">
            <AlertCircle className="w-3.5 h-3.5" /> Failed
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-800 text-slate-300 border border-slate-700">
            <Clock className="w-3.5 h-3.5" /> {status}
          </span>
        );
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 bg-slate-900/70 backdrop-blur sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-6 py-4 flex justify-between items-center">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center font-bold text-white">
              1P
            </div>
            <span className="text-xl font-bold tracking-tight text-white">OnePost</span>
            <span className="text-xs px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              Studio
            </span>
          </div>
          <button
            onClick={onLogout}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm transition cursor-pointer"
          >
            <LogOut className="w-4 h-4" /> Logout
          </button>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-6 pt-6 space-y-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
            <p className="text-xs text-slate-400 uppercase tracking-wider">Total Campaigns</p>
            <p className="text-2xl font-bold text-white mt-1">{totalPosts}</p>
          </div>
          <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
            <p className="text-xs text-slate-400 uppercase tracking-wider">Platform Deliveries</p>
            <p className="text-2xl font-bold text-emerald-400 mt-1">{publishedTargets}</p>
          </div>
          <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
            <p className="text-xs text-slate-400 uppercase tracking-wider">Scheduled Queue</p>
            <p className="text-2xl font-bold text-indigo-400 mt-1">{scheduledPosts}</p>
          </div>
          <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
            <div className="flex items-center justify-between">
              <p className="text-xs text-slate-400 uppercase tracking-wider">Delivery Rate</p>
              <BarChart3 className="w-4 h-4 text-slate-500" />
            </div>
            <p className="text-2xl font-bold text-white mt-1">{successRate}%</p>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Connected Social Channels ({accounts.length}/4)
            </h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {PLATFORMS.map((p) => {
              const linked = accounts.find((a) => a.platform === p.id);
              return (
                <div
                  key={p.id}
                  className={`p-3 rounded-xl border flex items-center justify-between ${
                    linked ? 'bg-emerald-500/5 border-emerald-500/30' : 'bg-slate-950/60 border-slate-800'
                  }`}
                >
                  <div className="truncate pr-2">
                    <p className="text-sm font-medium text-white">{p.label}</p>
                    <p className="text-xs text-slate-400 truncate">
                      {linked ? linked.account_handle : 'Not linked'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleAccount(p)}
                    className={`shrink-0 px-2.5 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1 transition cursor-pointer ${
                      linked
                        ? 'bg-slate-800 hover:bg-red-500/20 text-slate-300 hover:text-red-300'
                        : 'bg-indigo-600 hover:bg-indigo-500 text-white'
                    }`}
                  >
                    {linked ? <><Unlink className="w-3 h-3" /> Unlink</> : <><Link2 className="w-3 h-3" /> Connect</>}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <main className="max-w-6xl mx-auto px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <section className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-lg h-fit">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold text-white">Create Multi-Platform Post</h2>
            <button
              type="button"
              onClick={() => setShowPreview(!showPreview)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-indigo-300 border border-slate-700 cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" /> {showPreview ? 'Hide Preview' : 'Mobile Preview'}
            </button>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/40 text-red-400 text-sm">
              {error}
            </div>
          )}

          {/* Post Title + AI Auto-Caption Button */}
          <div className="mb-5">
            <label className="block text-sm font-medium text-slate-300 mb-1.5">Campaign / Post Topic</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., 15km Walking Challenge in Belagavi"
                className="flex-1 px-4 py-2.5 rounded-lg bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-indigo-500"
              />
              <button
                type="button"
                disabled={generatingAi}
                onClick={handleGenerateAiCaptions}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-purple-600/20 hover:bg-purple-600/30 text-purple-300 border border-purple-500/40 text-sm font-medium transition cursor-pointer shrink-0"
              >
                <Wand2 className="w-4 h-4" />
                {generatingAi ? 'Writing...' : 'AI Captions'}
              </button>
            </div>
          </div>

          {/* Optional Live Mobile Feed Preview */}
          {showPreview && (
            <div className="mb-6 p-4 rounded-2xl bg-slate-950 border border-indigo-500/30">
              <div className="flex justify-between items-center mb-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-indigo-400">
                  Live Feed Preview
                </span>
                <div className="flex gap-1.5">
                  {PLATFORMS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setPreviewPlatform(p.id)}
                      className={`px-2 py-1 rounded text-xs cursor-pointer ${
                        previewPlatform === p.id ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="max-w-sm mx-auto rounded-xl bg-slate-900 border border-slate-800 p-3.5 space-y-2.5">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-full bg-indigo-600 flex items-center justify-center text-xs font-bold">
                    1P
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-white">
                      {accounts.find((a) => a.platform === previewPlatform)?.account_handle || '@onepost_creator'}
                    </p>
                    <p className="text-[10px] text-slate-400 uppercase">{previewPlatform}</p>
                  </div>
                </div>
                {mediaPreview && (
                  <div className="rounded-lg overflow-hidden bg-black">
                    {mediaFile?.type.startsWith('video') ? (
                      <video src={mediaPreview} className="w-full max-h-48 object-contain" />
                    ) : (
                      <img src={mediaPreview} alt="Preview" className="w-full max-h-48 object-cover" />
                    )}
                  </div>
                )}
                <p className="text-xs text-slate-200 whitespace-pre-line">
                  {captions[previewPlatform] || title || 'Your tailored platform caption will appear here...'}
                </p>
              </div>
            </div>
          )}

          <div className="mb-5">
            <label className="block text-sm font-medium text-slate-300 mb-1.5">Media Attachment (Image or MP4)</label>
            {!mediaPreview ? (
              <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-slate-700 rounded-xl bg-slate-800/40 hover:bg-slate-800/70 transition cursor-pointer">
                <ImagePlus className="w-7 h-7 text-indigo-400 mb-1.5" />
                <span className="text-sm text-slate-300">Click to select an image or video</span>
                <span className="text-xs text-slate-500 mt-0.5">JPG, PNG, WEBP, or MP4</span>
                <input type="file" accept="image/*,video/mp4" onChange={handleFileChange} className="hidden" />
              </label>
            ) : (
              <div className="relative rounded-xl overflow-hidden border border-slate-700 bg-slate-950">
                {mediaFile?.type.startsWith('video') ? (
                  <video src={mediaPreview} controls className="w-full max-h-56 object-contain" />
                ) : (
                  <img src={mediaPreview} alt="Preview" className="w-full max-h-56 object-contain" />
                )}
                <button
                  type="button"
                  onClick={clearMedia}
                  className="absolute top-2 right-2 p-1.5 rounded-full bg-slate-900/80 text-white hover:bg-red-600 transition cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          <div className="mb-5">
            <label className="block text-sm font-medium text-slate-300 mb-2">Target Platforms</label>
            <div className="flex flex-wrap gap-2">
              {PLATFORMS.map((p) => {
                const active = selectedPlatforms.includes(p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => togglePlatform(p.id)}
                    className={`px-3.5 py-2 rounded-lg text-sm font-medium border transition cursor-pointer ${
                      active
                        ? 'bg-indigo-600/20 border-indigo-500 text-indigo-300'
                        : 'bg-slate-800/60 border-slate-700 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-4 mb-5">
            {PLATFORMS.filter((p) => selectedPlatforms.includes(p.id)).map((p, index) => (
              <div key={p.id} className="p-4 rounded-xl bg-slate-800/50 border border-slate-700/70">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-indigo-400">
                    {p.label} Caption
                  </span>
                  {index === 0 && selectedPlatforms.length > 1 && captions[p.id] && (
                    <button
                      type="button"
                      onClick={() => applyBaseCaptionToAll(captions[p.id])}
                      className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-indigo-300 cursor-pointer"
                    >
                      <Sparkles className="w-3 h-3" /> Copy to all platforms
                    </button>
                  )}
                </div>
                <textarea
                  rows={3}
                  value={captions[p.id]}
                  onChange={(e) => setCaptions({ ...captions, [p.id]: e.target.value })}
                  placeholder={p.placeholder}
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-indigo-500"
                />
              </div>
            ))}
          </div>

          <div className="mb-6 p-4 rounded-xl bg-slate-800/40 border border-slate-700/60">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
              Schedule Time (Optional)
            </label>
            <input
              type="datetime-local"
              value={scheduledAt}
              onChange={(e) => setScheduledAt(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              disabled={submitting}
              onClick={() => handleCreatePost('now')}
              className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-medium rounded-lg transition cursor-pointer"
            >
              <Send className="w-4 h-4" />
              {submitting ? 'Working...' : 'Publish Now'}
            </button>
            <button
              type="button"
              disabled={submitting || !scheduledAt}
              onClick={() => handleCreatePost('schedule')}
              className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 bg-emerald-600/20 hover:bg-emerald-600/30 disabled:opacity-40 text-emerald-300 border border-emerald-500/40 font-medium rounded-lg transition cursor-pointer"
            >
              <CalendarClock className="w-4 h-4" /> Schedule
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => handleCreatePost('draft')}
              className="inline-flex items-center justify-center gap-2 py-2.5 px-4 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-200 font-medium rounded-lg border border-slate-700 transition cursor-pointer"
            >
              <Save className="w-4 h-4" /> Draft
            </button>
          </div>
        </section>

        <section className="lg:col-span-5 space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-lg font-semibold text-white">Recent Posts ({posts.length})</h2>
            <button
              onClick={fetchDashboardData}
              className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-white cursor-pointer"
              title="Refresh posts"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>

          {posts.length === 0 ? (
            <div className="p-8 text-center rounded-2xl bg-slate-900/50 border border-slate-800 text-slate-500 text-sm">
              No posts yet. Create or schedule your first multi-platform post on the left!
            </div>
          ) : (
            posts.map((post) => (
              <div key={post.id} className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <h3 className="font-semibold text-white">{post.title || 'Untitled Post'}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {post.scheduled_at && post.status === 'scheduled'
                        ? `Scheduled for ${new Date(post.scheduled_at).toLocaleString()}`
                        : `Created ${new Date(post.created_at).toLocaleString()}`}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {statusBadge(post.status)}
                    <button
                      onClick={() => handleDeletePost(post.id)}
                      className="p-1 text-slate-500 hover:text-red-400 transition cursor-pointer"
                      title="Delete post"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {post.media_url && (
                  <div className="rounded-lg overflow-hidden border border-slate-800 bg-slate-950">
                    {post.media_url.endsWith('.mp4') ? (
                      <video src={post.media_url} controls className="w-full max-h-44 object-contain" />
                    ) : (
                      <img src={post.media_url} alt={post.title} className="w-full max-h-44 object-cover" />
                    )}
                  </div>
                )}

                <div className="space-y-2 pt-2 border-t border-slate-800/80">
                  {post.targets.map((t) => (
                    <div
                      key={t.id}
                      className="flex items-center justify-between text-xs bg-slate-950/60 px-3 py-2 rounded-lg border border-slate-800/60"
                    >
                      <div className="truncate pr-2">
                        <span className="font-semibold uppercase text-slate-300 mr-2">{t.platform}</span>
                        <span className="text-slate-400">{t.caption}</span>
                      </div>
                      <span
                        className={`shrink-0 font-medium ${
                          t.status === 'published'
                            ? 'text-emerald-400'
                            : t.status === 'failed'
                            ? 'text-red-400'
                            : t.status === 'scheduled'
                            ? 'text-indigo-400'
                            : 'text-slate-400'
                        }`}
                      >
                        {t.status}
                      </span>
                    </div>
                  ))}
                </div>

                {post.status !== 'published' && (
                  <button
                    onClick={() => handlePublishDraft(post.id)}
                    disabled={publishingId === post.id}
                    className="w-full py-2 px-3 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 text-xs font-medium transition cursor-pointer"
                  >
                    {publishingId === post.id ? 'Publishing...' : 'Publish Now / Retry'}
                  </button>
                )}
              </div>
            ))
          )}
        </section>
      </main>
    </div>
  );
}
