-- Verifikasi & pastikan unique constraint untuk upsert snapshot pada tabel kegiatan_mudamudi.
-- Aman dijalankan berulang kali (idempoten).

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conrelid = 'public.kegiatan_mudamudi'::regclass
      AND contype IN ('p', 'u')
      AND conkey = (
        SELECT array_agg(attnum ORDER BY attnum)
        FROM pg_attribute
        WHERE attrelid = 'public.kegiatan_mudamudi'::regclass
          AND attname IN ('kegiatan_id', 'mudamudi_id')
      )
  ) THEN
    ALTER TABLE public.kegiatan_mudamudi
      ADD CONSTRAINT kegiatan_mudamudi_kegiatan_mudamudi_key
      UNIQUE (kegiatan_id, mudamudi_id);
  END IF;
END $$;
