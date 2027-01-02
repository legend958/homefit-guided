import { Link } from "react-router-dom";
import { getUserProfile } from "@/features/profile/profileStore";

interface ProfileAvatarButtonProps {
  to?: string;
  size?: number;
}

/** Top-right profile icon; shows the user's uploaded profile picture when set. */
export function ProfileAvatarButton({ to = "/profile", size = 40 }: ProfileAvatarButtonProps) {
  const profile = getUserProfile();

  return (
    <Link
      to={to}
      aria-label="Open profile"
      data-testid="profile-avatar-button"
      className="inline-flex shrink-0 items-center justify-center rounded-full border border-coral/30 bg-coral-soft text-coral-dark transition-colors hover:border-coral"
      style={{ width: size, height: size }}
    >
      {profile.photo ? (
        <img
          src={profile.photo}
          alt={profile.name ? `${profile.name}'s profile photo` : "Your profile photo"}
          data-testid="profile-avatar-image"
          className="h-full w-full rounded-full object-cover"
        />
      ) : (
        <svg viewBox="0 0 24 24" className="h-3/5 w-3/5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <circle cx="12" cy="8" r="4" />
          <path d="M4.5 20c1.4-3.6 4.1-5.4 7.5-5.4s6.1 1.8 7.5 5.4" strokeLinecap="round" />
        </svg>
      )}
    </Link>
  );
}
