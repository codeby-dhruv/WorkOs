import { FormEvent, useState } from 'react';
import { ArrowLeft, Camera, Loader2, Save } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../providers/AuthProvider';
import { updateUserProfile } from '../services/authService';

export function ProfileSetupPage() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState(profile?.name || user?.displayName || '');
  const [image, setImage] = useState<File | undefined>();
  const [preview, setPreview] = useState(profile?.profileImage || user?.photoURL || '');
  const [saving, setSaving] = useState(false);

  const handleImage = (file?: File) => {
    if (!file) return;
    setImage(file);
    setPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!user?.email) return;
    setSaving(true);
    try {
      const result = await updateUserProfile(user.uid, name || user.email.split('@')[0], user.email, image);
      if (result.imageUploadFailed) {
        toast.error('Profile saved, but image compression failed.');
      } else {
        toast.success('Profile saved');
      }
      navigate('/');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Unable to save profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="mx-auto max-w-3xl px-4 py-6 sm:px-6">
      <button className="soft-button mb-5" onClick={() => navigate('/')}>
        <ArrowLeft className="h-4 w-4" />
        Back
      </button>
      <form onSubmit={handleSubmit} className="glass-panel rounded-3xl p-6 sm:p-8">
        <h1 className="text-2xl font-black">Profile Setup</h1>
        <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">Your profile appears across the shared team feed.</p>

        <div className="mt-8 flex flex-col items-center gap-5 sm:flex-row">
          <label className="group relative cursor-pointer">
            <img
              src={preview || `https://api.dicebear.com/9.x/initials/svg?seed=${name || 'Team'}`}
              alt=""
              className="h-28 w-28 rounded-full object-cover ring-4 ring-chat-mint/30"
            />
            <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/35 text-white opacity-0 transition group-hover:opacity-100">
              <Camera className="h-6 w-6" />
            </span>
            <input type="file" accept="image/*" className="hidden" onChange={(event) => handleImage(event.target.files?.[0])} />
          </label>
          <div className="w-full flex-1 space-y-4">
            <input className="field" value={name} onChange={(event) => setName(event.target.value)} placeholder="Display name" />
            <input className="field opacity-70" value={user?.email || ''} disabled />
          </div>
        </div>

        <button className="primary-button mt-8 w-full sm:w-auto" disabled={saving}>
          {saving ? <Loader2 className="h-5 w-5 animate-spin" /> : <Save className="h-5 w-5" />}
          Save Profile
        </button>
      </form>
    </main>
  );
}
