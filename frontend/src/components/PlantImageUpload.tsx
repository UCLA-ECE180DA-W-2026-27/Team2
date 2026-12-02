import "./PlantImageUpload.css";
import { useEffect, useState, useCallback } from "react";
import { supabase } from "../lib/supabase";
import {
  ALLOWED_TYPES,
  validateImage,
  buildImagePath,
} from "../lib/image-validation";

const BUCKET = "imagesOfPlants";

type PlantImage = {
  id: string;
  image_path: string;
  image_description: string | null;
  created_at: string;
  url: string | null;
};

export default function PlantImageUpload({
  plantId,
  userId,
}: {
  plantId: string;
  userId: string;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [description, setDescription] = useState("");
  const [images, setImages] = useState<PlantImage[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  const loadImages = useCallback(async () => {
    const { data, error } = await supabase
      .from("plant_images")
      .select("id, image_path, image_description, created_at")
      .eq("user_id", userId)
      .eq("plant_id", plantId)
      .order("created_at", { ascending: false });

    if (error) {
      setMessage(error.message);
      return;
    }

    const rows = data ?? [];

    const results = await Promise.all(
      rows.map(async (row) => {
        const { data: signed } = await supabase.storage
          .from(BUCKET)
          .createSignedUrl(row.image_path, 3600);

        return {
          ...row,
          url: signed?.signedUrl ?? null,
        };
      })
    );

    setImages(results);
  }, [userId, plantId]);

  useEffect(() => {
  const timer = window.setTimeout(() => {
    void loadImages();
  }, 0);

  return () => window.clearTimeout(timer);
  }, [loadImages]);

  async function uploadImage() {
    if (!file || busy) return;

    setBusy(true);
    setMessage("");

    try {
      const path = buildImagePath(
        userId,
        plantId,
        file.name,
        crypto.randomUUID()
      );

      const { error: uploadError } = await supabase.storage
        .from(BUCKET)
        .upload(path, file, {
          contentType: file.type,
          upsert: false,
        });

      if (uploadError) throw uploadError;

      const { error: databaseError } = await supabase
        .from("plant_images")
        .insert({
          user_id: userId,
          plant_id: plantId,
          image_path: path,
          image_description: description.trim() || null,
        });

      if (databaseError) {
        const { error: cleanupError } = await supabase.storage
          .from(BUCKET)
          .remove([path]);

        throw new Error(
          databaseError.message +
            (cleanupError
              ? " Uploaded file cleanup also failed."
              : "")
        );
      }

      setMessage("Photo uploaded successfully!");
      setFile(null);
      setPreview(null);
      setDescription("");

      await loadImages();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : String(error)
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="plant-photos">
      <h2>Plant Photos</h2>
      <p>Track your plant's growth and visible changes.</p>

      <input
        type="file"
        aria-label="Select plant photo"
        accept={ALLOWED_TYPES.join(",")}
        disabled={busy}
        onChange={(e) => {
          const selected = e.target.files?.[0];
          if (!selected) return;

          const error = validateImage(selected);

          if (error) {
            setMessage(error);
            setFile(null);
            setPreview(null);
            e.target.value = "";
            return;
          }

          setFile(selected);
          setPreview(URL.createObjectURL(selected));
          setMessage("");
          e.target.value = "";
        }}
      />

      {preview && (
        <img
          className="plant-photo-preview"
          src={preview}
          alt="Selected plant preview"
        />
      )}

      <label htmlFor="image-description">
        Image Description
      </label>

      <textarea
        id="image-description"
        placeholder="Describe any visible changes in your plant..."
        value={description}
        disabled={busy}
        onChange={(e) => setDescription(e.target.value)}
        rows={4}
      />

      <button
        type="button"
        onClick={uploadImage}
        disabled={!file || busy}
      >
        {busy ? "Uploading..." : "Upload Plant Image"}
      </button>

      {message && <p role="status">{message}</p>}

      <h3>Photo History</h3>

      {images.length === 0 && (
        <p>No photos uploaded yet.</p>
      )}

      <div className="plant-photo-gallery">
        {images.map((image) => (
          <figure key={image.id}>
            {image.url ? (
              <img
                src={image.url}
                alt={image.image_description || "Plant photo"}
              />
            ) : (
              <p>Image unavailable</p>
            )}

            <figcaption>
              <p>
                {image.image_description || "No description"}
              </p>
              <small>
                {new Date(image.created_at).toLocaleString()}
              </small>
            </figcaption>
          </figure>
        ))}
      </div>

      <button
        type="button"
        disabled={busy}
        onClick={async () => {
          const { error } = await supabase.auth.signOut();
          if (error) setMessage(error.message);
        }}
      >
        Sign Out
      </button>
    </section>
  );
}
