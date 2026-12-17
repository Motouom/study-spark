import { pendingRead } from "@/lib/pending-read";
import { createContext, useContext, useCallback, useEffect, useMemo, useState } from "react";
import type { StudentProfile } from "@/lib/study-reference-data";
import { supabase, supabaseConfigured } from "@/lib/supabase";
import { getSupabaseDisplayName, useSupabaseUser } from "@/hooks/use-supabase-user";
import { normalizeProfile, profileFromRow, profileKey, type ProfileRow } from "@/lib/profile";

const SAVE_TIMEOUT_MS = 12000;
const PROFILE_CHANGED_EVENT = "studyspark:profile-changed";
const SUBSCRIPTION_REFRESH_KEY = "studyspark.subscription-refreshed-at";
const SUBSCRIPTION_REFRESH_INTERVAL_MS = 5 * 60 * 1000;

type ProfileChangedDetail = {
  userId: string;
  profile: StudentProfile | null;
};

export function clearStudySparkLocalData() {
  try {
    for (const key of Object.keys(sessionStorage))
      if (
        key === SUBSCRIPTION_REFRESH_KEY ||
        key.startsWith(SUBSCRIPTION_REFRESH_KEY + ".") ||
        key.startsWith("studyspark.checkout.") ||
        key === "studyspark.pricing"
      )
        sessionStorage.removeItem(key);
  } catch {
    /* Optional storage. */
  }
  try {
    for (const key of Object.keys(localStorage)) {
      if (
        key.startsWith("studyspark.study-chat.history.") ||
        key.startsWith("studyspark.content.") ||
        key.startsWith(profileKey("")) ||
        key.startsWith("studyspark.exam.") ||
        key === SUBSCRIPTION_REFRESH_KEY
      ) {
        localStorage.removeItem(key);
      }
    }
  } catch {
    /* Storage restrictions must not prevent sign-out. */
  }
}

const refresh = pendingRead<void>();
export function refreshSubscription(userId: string) {
  return refresh(userId, async () => {
    const key = SUBSCRIPTION_REFRESH_KEY + "." + userId;
    try {
      const last = Number(sessionStorage.getItem(key));
      if (last && Date.now() - last < SUBSCRIPTION_REFRESH_INTERVAL_MS) return;
    } catch {
      /* Storage is optional. */
    }
    if (!supabase) return;
    const { error } = await supabase.rpc("refresh_my_subscription_status");
    if (error) {
      console.warn("Subscription refresh failed", error.code);
      return;
    }
    try {
      sessionStorage.setItem(key, String(Date.now()));
    } catch {
      /* Retry on the next mount. */
    }
  });
}
export const StudyProfileContext = createContext<ReturnType<typeof useProfileSource> | null>(null);
export function useStudyProfile() {
  const value = useContext(StudyProfileContext);
  if (!value) throw new Error("StudyProfileContext missing");
  return value;
}
function readLocalProfile(userId: string) {
  const saved = localStorage.getItem(profileKey(userId));
  if (!saved) return null;

  try {
    return normalizeProfile(JSON.parse(saved) as Partial<StudentProfile>);
  } catch {
    localStorage.removeItem(profileKey(userId));
    return null;
  }
}

function withTimeout<T>(promise: Promise<T>, message: string): Promise<T> {
  return new Promise((resolve, reject) => {
    const timeout = window.setTimeout(() => reject(new Error(message)), SAVE_TIMEOUT_MS);
    promise
      .then(resolve)
      .catch(reject)
      .finally(() => window.clearTimeout(timeout));
  });
}

export function useProfileSource() {
  const { user, loaded: userLoaded } = useSupabaseUser();
  const [owner, setOwner] = useState<string | null>(null);
  const [profile, setProfileState] = useState<StudentProfile | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!userLoaded) return;
    setOwner(user?.id ?? null);
    setError(null);
    setProfileState(null);
    // Remove caches written by older builds, including previously unlocked Markdown.
    try {
      for (const key of Object.keys(localStorage)) {
        if (key.startsWith(profileKey(""))) {
          try {
            const old = JSON.parse(localStorage.getItem(key) ?? "null");
            if (old?.locationLatitude != null || old?.locationLongitude != null) {
              localStorage.setItem(key, JSON.stringify(normalizeProfile(old)));
            }
          } catch {
            localStorage.removeItem(key);
          }
        }
        if (
          key.startsWith("studyspark.study-chat.history.") ||
          key.startsWith("studyspark.content.")
        )
          localStorage.removeItem(key);
      }
    } catch {
      /* Storage may be unavailable. */
    }

    if (!user) {
      setProfileState(null);
      setLoaded(true);
      setError(null);
      return;
    }

    if (supabaseConfigured() && supabase) {
      setLoaded(false);
      const client = supabase;
      let active = true;

      void (async () => {
        await refreshSubscription(user.id);
        if (!active) return;
        const { data, error: fetchError } = await client
          .from("student_profiles")
          .select(
            "name, language, education_system, country, region, city, location_verified, location_verified_at, level, class_level, series, subjects, plan, premium_until",
          )
          .eq("user_id", user.id)
          .maybeSingle();

        if (!active) return;

        if (fetchError) {
          console.error("Could not load study profile", fetchError);
          // Keep any cached profile and surface the error so callers can
          // distinguish "no profile yet" from "profile fetch failed" — a
          // transient network error must not funnel a signed-in user into
          // onboarding.
          setError(fetchError.message);
          setLoaded(true);
          return;
        }

        const remoteProfile = data ? profileFromRow(data as unknown as ProfileRow) : null;

        try {
          if (remoteProfile) {
            localStorage.setItem(profileKey(user.id), JSON.stringify(remoteProfile));
          } else {
            localStorage.removeItem(profileKey(user.id));
          }
        } catch {
          /* Keep the remote profile usable even if storage is full. */
        }
        setProfileState(remoteProfile);
        setError(null);
        setLoaded(true);
      })().catch(() => {
        if (active) {
          setError("Could not load your profile.");
          setLoaded(true);
        }
      });
      return () => {
        active = false;
      };
    }

    setProfileState(readLocalProfile(user.id));
    setLoaded(true);
  }, [user, userLoaded]);

  useEffect(() => {
    if (!user) return;

    const handleProfileChanged = (event: Event) => {
      const detail = (event as CustomEvent<ProfileChangedDetail>).detail;
      if (detail?.userId !== user.id) return;
      setProfileState(detail.profile);
      setLoaded(true);
    };

    window.addEventListener(PROFILE_CHANGED_EVENT, handleProfileChanged);
    return () => window.removeEventListener(PROFILE_CHANGED_EVENT, handleProfileChanged);
  }, [user]);

  const saveProfile = useCallback(
    async (nextProfile: StudentProfile) => {
      if (!user) throw new Error("You must be signed in before creating a study profile.");

      if (supabaseConfigured() && supabase) {
        const { data, error } = await withTimeout(
          Promise.resolve(
            supabase.rpc("update_student_profile", {
              profile_name: nextProfile.name,
              profile_language: nextProfile.language,
              profile_education_system: nextProfile.educationSystem,
              profile_country: nextProfile.country,
              profile_region: nextProfile.region,
              profile_city: nextProfile.city,
              profile_location_verified: nextProfile.locationVerified,
              profile_location_latitude: null,
              profile_location_longitude: null,
              profile_location_verified_at: nextProfile.locationVerifiedAt,
              profile_level: nextProfile.level,
              profile_class_level: nextProfile.classLevel,
              profile_series: nextProfile.series,
              profile_subjects: nextProfile.subjects,
            }),
          ).then((result) => result),
          "Saving took too long. Check your Supabase connection and database tables.",
        );

        if (error) {
          console.error("Could not save study profile", error);
          throw error;
        }

        const rows = Array.isArray(data) ? data : data ? [data] : [];
        if (rows[0]) {
          nextProfile = profileFromRow(rows[0] as unknown as ProfileRow);
        }
      }

      try {
        localStorage.setItem(profileKey(user.id), JSON.stringify(nextProfile));
      } catch {
        if (!supabaseConfigured()) throw new Error("Local storage unavailable");
      }
      setProfileState(nextProfile);
      window.dispatchEvent(
        new CustomEvent<ProfileChangedDetail>(PROFILE_CHANGED_EVENT, {
          detail: { userId: user.id, profile: nextProfile },
        }),
      );
    },
    [user],
  );

  const displayName = useMemo(
    () => profile?.name ?? getSupabaseDisplayName(user) ?? null,
    [profile, user],
  );

  const current = owner === (user?.id ?? null);
  return {
    user,
    loaded: current && userLoaded && loaded,
    profile: current ? profile : null,
    profileError: current ? error : null,
    saveProfile,
    displayName: current ? displayName : null,
  };
}
