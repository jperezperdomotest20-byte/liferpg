import { useCallback, useEffect, useState } from "react";
import { supabase } from "../supabaseClient";

export interface UserProfile {
  user_id: string;
  display_name: string;
  bio: string;
  avatar_url: string | null;
  updated_at?: string;
}

const LOCAL_PROFILE_KEY = "liferpg_user_profile_fallback_v1";
const HAS_REMOTE_SUPABASE = Boolean(
  import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
);

function readLocalProfile(userId: string): UserProfile {
  try {
    const raw = localStorage.getItem(`${LOCAL_PROFILE_KEY}_${userId}`);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<UserProfile>;
      return {
        user_id: userId,
        display_name: parsed.display_name ?? "",
        bio: parsed.bio ?? "",
        avatar_url: parsed.avatar_url ?? null,
        updated_at: parsed.updated_at,
      };
    }
  } catch {
    // ignore storage read error
  }
  return {
    user_id: userId,
    display_name: "",
    bio: "",
    avatar_url: null,
  };
}

function writeLocalProfile(profile: UserProfile) {
  try {
    localStorage.setItem(
      `${LOCAL_PROFILE_KEY}_${profile.user_id}`,
      JSON.stringify(profile)
    );
  } catch {
    // ignore storage write error
  }
}

async function optimizeAvatarImage(file: File): Promise<{
  blob: Blob;
  dataUrl: string;
  mimeType: string;
  ext: string;
}> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("No se pudo leer la imagen."));
      image.src = objectUrl;
    });

    const maxSide = 512;
    const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
    const targetW = Math.max(1, Math.round(img.width * scale));
    const targetH = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("No se pudo procesar la imagen en el navegador.");
    }
    ctx.drawImage(img, 0, 0, targetW, targetH);

    const mimeType = "image/webp";
    const ext = "webp";

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => {
          if (b) resolve(b);
          else reject(new Error("Error al comprimir la imagen."));
        },
        mimeType,
        0.85
      );
    });

    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error("Error al leer imagen procesada."));
      reader.readAsDataURL(blob);
    });

    return { blob, dataUrl, mimeType, ext };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function useUserProfile(userId: string) {
  const [profile, setProfile] = useState<UserProfile>(() =>
    readLocalProfile(userId)
  );
  const [loading, setLoading] = useState(true);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  useEffect(() => {
    let active = true;

    async function fetchProfile() {
      const { data, error } = await supabase
        .from("user_profiles")
        .select("user_id, display_name, bio, avatar_url, updated_at")
        .eq("user_id", userId)
        .limit(1);

      if (!active) return;

      if (!error && data && data.length > 0) {
        const row = data[0] as UserProfile;
        const normalized: UserProfile = {
          user_id: userId,
          display_name: row.display_name ?? "",
          bio: row.bio ?? "",
          avatar_url: row.avatar_url ?? null,
          updated_at: row.updated_at,
        };
        setProfile(normalized);
        writeLocalProfile(normalized);
      } else {
        setProfile(readLocalProfile(userId));
      }
      setLoading(false);
    }

    void fetchProfile();

    return () => {
      active = false;
    };
  }, [userId]);

  const saveProfileDetails = useCallback(
    async (updates: {
      display_name?: string;
      bio?: string;
      avatar_url?: string | null;
    }): Promise<{ error: string | null }> => {
      const next: UserProfile = {
        ...profile,
        ...updates,
        user_id: userId,
        updated_at: new Date().toISOString(),
      };
      setProfile(next);
      writeLocalProfile(next);

      const { error } = await supabase.from("user_profiles").upsert(
        {
          user_id: userId,
          display_name: next.display_name,
          bio: next.bio,
          avatar_url: next.avatar_url,
          updated_at: next.updated_at,
        },
        { onConflict: "user_id" }
      );

      if (error) {
        return { error: error.message };
      }
      return { error: null };
    },
    [profile, userId]
  );

  const uploadAvatar = useCallback(
    async (file: File): Promise<{ error: string | null; warning?: string }> => {
      const validTypes = [
        "image/png",
        "image/jpeg",
        "image/webp",
        "image/gif",
      ];
      if (!validTypes.includes(file.type)) {
        return { error: "Formato no compatible. Usá PNG, JPG, WEBP o GIF." };
      }
      if (file.size > 5 * 1024 * 1024) {
        return { error: "La imagen supera los 5 MB máximos." };
      }

      setUploadingAvatar(true);
      try {
        const optimized = await optimizeAvatarImage(file);

        if (HAS_REMOTE_SUPABASE && supabase.storage) {
          const filePath = `${userId}/avatar.${optimized.ext}`;
          const { error: uploadErr } = await supabase.storage
            .from("avatars")
            .upload(filePath, optimized.blob, {
              contentType: optimized.mimeType,
              upsert: true,
            });

          if (uploadErr) {
            await saveProfileDetails({ avatar_url: optimized.dataUrl });
            return {
              error: null,
              warning: `No se pudo subir al bucket "avatars" (${uploadErr.message}). Se guardó localmente en este dispositivo; ejecutá el SQL en Supabase para habilitar Storage.`,
            };
          }

          const { data: pub } = supabase.storage
            .from("avatars")
            .getPublicUrl(filePath);
          const publicUrl = `${pub.publicUrl}?v=${Date.now()}`;
          const saveRes = await saveProfileDetails({ avatar_url: publicUrl });
          if (saveRes.error) {
            return {
              error: null,
              warning: `Imagen subida al Storage, pero falta la tabla user_profiles (${saveRes.error}). Ejecutá el SQL en Supabase.`,
            };
          }
          return { error: null };
        }

        // Local fallback mode without remote Supabase env vars
        const res = await saveProfileDetails({ avatar_url: optimized.dataUrl });
        return { error: res.error };
      } catch (err) {
        return {
          error:
            err instanceof Error
              ? err.message
              : "No se pudo procesar la imagen de perfil.",
        };
      } finally {
        setUploadingAvatar(false);
      }
    },
    [saveProfileDetails, userId]
  );

  const removeAvatar = useCallback(async (): Promise<{ error: string | null }> => {
    setUploadingAvatar(true);
    try {
      if (HAS_REMOTE_SUPABASE && supabase.storage) {
        await supabase.storage
          .from("avatars")
          .remove([`${userId}/avatar.webp`, `${userId}/avatar.png`, `${userId}/avatar.jpg`]);
      }
      return await saveProfileDetails({ avatar_url: null });
    } finally {
      setUploadingAvatar(false);
    }
  }, [saveProfileDetails, userId]);

  return {
    profile,
    loading,
    uploadingAvatar,
    saveProfileDetails,
    uploadAvatar,
    removeAvatar,
  };
}
