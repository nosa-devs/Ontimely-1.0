import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeftIcon,
  CaretDownIcon,
  PencilSimpleIcon
} from '@phosphor-icons/react';

function Profile({
  user,
  onBack,
  onSaveProfile
}) {
  const fileInputRef = useRef(null);
  const nameInputRef = useRef(null);

  const initialName =
    user?.user_metadata?.name ||
    (user?.email ? user.email.split('@')[0] : 'Student');
  const initialAvatar =
    user?.user_metadata?.avatar_url || user?.user_metadata?.picture || '';
  const email = user?.email || '';

  const [name, setName] = useState(initialName);
  const [avatarPreview, setAvatarPreview] = useState(initialAvatar);
  const [isEditingName, setIsEditingName] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');

  useEffect(() => {
    setName(initialName);
    setAvatarPreview(initialAvatar);
  }, [initialName, initialAvatar]);

  const handlePickImage = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      setAvatarPreview(dataUrl);
      setStatusMessage('');
      onSaveProfile?.({ name: name.trim() || initialName, avatarUrl: dataUrl });
    };
    reader.readAsDataURL(file);
  };

  const handleFocusName = () => {
    setIsEditingName(true);
    setStatusMessage('');
    setTimeout(() => {
      nameInputRef.current?.focus();
    }, 0);
  };

  const handleCommitName = async () => {
    setIsEditingName(false);
    const trimmed = name.trim();
    if (!trimmed) {
      setName(initialName);
      return;
    }
    if (trimmed === initialName) return;

    setSaving(true);
    setStatusMessage('');
    const result = await onSaveProfile?.({
      name: trimmed,
      avatarUrl: avatarPreview
    });
    setSaving(false);

    if (result?.error) {
      setStatusMessage(result.error);
    } else if (result !== false) {
      setStatusMessage('Saved');
    }
  };

  return (
    <div className="app profile-app">
      <div className="profile-header">
        <button
          type="button"
          className="btn btn-ghost icon icon-sm"
          aria-label="Back"
          onClick={onBack}
        >
          <ArrowLeftIcon size={20} />
        </button>
        <h2>Profile</h2>
      </div>

      <div className="profile-avatar-row">
        <div className="profile-avatar-circle" aria-hidden="true">
          {avatarPreview ? (
            <img src={avatarPreview} alt="" />
          ) : (
            <span>{(name || 'U').slice(0, 1).toUpperCase()}</span>
          )}
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="profile-file-input"
          onChange={handleFileChange}
        />

        <button
          type="button"
          className="profile-change-pic-btn"
          onClick={handlePickImage}
          disabled={saving}
        >
          Change Profile Picture
        </button>
      </div>

      <div className="profile-fields">
        <div
          className={`profile-pill profile-name-pill ${isEditingName ? 'is-editing' : ''}`}
          onClick={() => {
            if (!isEditingName) handleFocusName();
          }}
        >
          <input
            ref={nameInputRef}
            type="text"
            className="profile-name-input"
            value={name}
            readOnly={!isEditingName}
            onChange={(e) => setName(e.target.value)}
            onBlur={handleCommitName}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.currentTarget.blur();
              }
            }}
            aria-label="Name"
          />

          <button
            type="button"
            className="profile-icon-btn"
            aria-label="Edit name"
            onClick={(e) => {
              e.stopPropagation();
              if (isEditingName) {
                handleCommitName();
              } else {
                handleFocusName();
              }
            }}
          >
            <PencilSimpleIcon size={18} />
          </button>
        </div>

        <div className="profile-pill profile-email-pill">
          <span className="profile-email-text">{email}</span>
        </div>
      </div>

      {statusMessage && <p className="profile-status">{statusMessage}</p>}
    </div>
  );
}

export default Profile;