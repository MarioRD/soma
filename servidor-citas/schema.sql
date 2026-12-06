-- Citas de Soma (Cloudflare D1). Una fila por hora apartada: UNIQUE(inicio) impide dos citas a la misma hora,
-- también si dos personas confirman en el mismo instante.
CREATE TABLE IF NOT EXISTS citas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  inicio INTEGER NOT NULL UNIQUE,      -- instante de inicio en ms (UTC)
  lugar TEXT NOT NULL,                 -- consultorio | linea
  nombre TEXT NOT NULL,
  telefono TEXT NOT NULL,              -- 10 dígitos; vacío en horas bloqueadas por la Mtra. Lidia
  creada INTEGER NOT NULL,
  ip TEXT,                             -- huella de la IP (hash), solo para frenar abusos
  bloqueo INTEGER NOT NULL DEFAULT 0,  -- 1 = hora bloqueada desde el panel, no es una cita
  recordada INTEGER NOT NULL DEFAULT 0, -- 1 = ya se envió el recordatorio
  gcal TEXT                            -- id del evento en Google Calendar (para borrarlo si se cancela)
);
CREATE INDEX IF NOT EXISTS citas_telefono ON citas (telefono);
CREATE INDEX IF NOT EXISTS citas_creada ON citas (creada);
