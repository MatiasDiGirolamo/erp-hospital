DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'Role') THEN
    RAISE EXCEPTION 'Enum Role no encontrado';
  END IF;
END $$;

DO $$
BEGIN
  ALTER TYPE "Role" ADD VALUE IF NOT EXISTS 'SUPERADMIN';
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS "empresas" (
  "id" TEXT NOT NULL,
  "nombre" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "cuit" TEXT,
  "email" TEXT,
  "telefono" TEXT,
  "direccion" TEXT,
  "razonSocial" TEXT,
  "activa" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "empresas_pkey" PRIMARY KEY ("id")
);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'empresas_slug_key') THEN
    CREATE UNIQUE INDEX "empresas_slug_key" ON "empresas"("slug");
  END IF;
END $$;

INSERT INTO "empresas" ("id", "nombre", "slug", "cuit", "email", "telefono", "direccion", "razonSocial", "activa")
VALUES (
  '00000000-0000-0000-0000-000000000001',
  'Hospital de Adicciones Demo',
  'hospital',
  '30-12345678-9',
  'admin@hospital.com',
  '11-4000-0000',
  'Av. Siempre Viva 123, CABA',
  'Hospital de Adicciones Demo SRL',
  true
)
ON CONFLICT ("slug") DO UPDATE SET
  "nombre" = EXCLUDED."nombre",
  "email" = EXCLUDED."email",
  "telefono" = EXCLUDED."telefono",
  "direccion" = EXCLUDED."direccion",
  "razonSocial" = EXCLUDED."razonSocial",
  "cuit" = EXCLUDED."cuit",
  "activa" = true,
  "updatedAt" = CURRENT_TIMESTAMP;

ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "empresaId" TEXT;
ALTER TABLE "pacientes" ADD COLUMN IF NOT EXISTS "empresaId" TEXT;
ALTER TABLE "historias_clinicas" ADD COLUMN IF NOT EXISTS "empresaId" TEXT;
ALTER TABLE "obras_sociales" ADD COLUMN IF NOT EXISTS "empresaId" TEXT;
ALTER TABLE "pacientes_obras_sociales" ADD COLUMN IF NOT EXISTS "empresaId" TEXT;
ALTER TABLE "planes" ADD COLUMN IF NOT EXISTS "empresaId" TEXT;
ALTER TABLE "pagos" ADD COLUMN IF NOT EXISTS "empresaId" TEXT;
ALTER TABLE "gastos" ADD COLUMN IF NOT EXISTS "empresaId" TEXT;
ALTER TABLE "facturas" ADD COLUMN IF NOT EXISTS "empresaId" TEXT;

UPDATE "users" SET "empresaId" = '00000000-0000-0000-0000-000000000001' WHERE "empresaId" IS NULL;
UPDATE "pacientes" SET "empresaId" = '00000000-0000-0000-0000-000000000001' WHERE "empresaId" IS NULL;
UPDATE "historias_clinicas" SET "empresaId" = '00000000-0000-0000-0000-000000000001' WHERE "empresaId" IS NULL;
UPDATE "obras_sociales" SET "empresaId" = '00000000-0000-0000-0000-000000000001' WHERE "empresaId" IS NULL;
UPDATE "pacientes_obras_sociales" SET "empresaId" = '00000000-0000-0000-0000-000000000001' WHERE "empresaId" IS NULL;
UPDATE "planes" SET "empresaId" = '00000000-0000-0000-0000-000000000001' WHERE "empresaId" IS NULL;
UPDATE "pagos" SET "empresaId" = '00000000-0000-0000-0000-000000000001' WHERE "empresaId" IS NULL;
UPDATE "gastos" SET "empresaId" = '00000000-0000-0000-0000-000000000001' WHERE "empresaId" IS NULL;
UPDATE "facturas" SET "empresaId" = '00000000-0000-0000-0000-000000000001' WHERE "empresaId" IS NULL;

ALTER TABLE "pacientes" ALTER COLUMN "empresaId" SET NOT NULL;
ALTER TABLE "historias_clinicas" ALTER COLUMN "empresaId" SET NOT NULL;
ALTER TABLE "obras_sociales" ALTER COLUMN "empresaId" SET NOT NULL;
ALTER TABLE "pacientes_obras_sociales" ALTER COLUMN "empresaId" SET NOT NULL;
ALTER TABLE "planes" ALTER COLUMN "empresaId" SET NOT NULL;
ALTER TABLE "pagos" ALTER COLUMN "empresaId" SET NOT NULL;
ALTER TABLE "gastos" ALTER COLUMN "empresaId" SET NOT NULL;
ALTER TABLE "facturas" ALTER COLUMN "empresaId" SET NOT NULL;

ALTER TABLE "users" DROP CONSTRAINT IF EXISTS "users_email_key";
ALTER TABLE "pacientes" DROP CONSTRAINT IF EXISTS "pacientes_dni_key";
ALTER TABLE "obras_sociales" DROP CONSTRAINT IF EXISTS "obras_sociales_nombre_key";
ALTER TABLE "obras_sociales" DROP CONSTRAINT IF EXISTS "obras_sociales_codigo_key";
ALTER TABLE "pacientes_obras_sociales" DROP CONSTRAINT IF EXISTS "pacientes_obras_sociales_pacienteId_obraSocialId_key";

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'users_empresaId_fkey') THEN
    ALTER TABLE "users"
      ADD CONSTRAINT "users_empresaId_fkey"
      FOREIGN KEY ("empresaId") REFERENCES "empresas"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'pacientes_empresaId_fkey') THEN
    ALTER TABLE "pacientes"
      ADD CONSTRAINT "pacientes_empresaId_fkey"
      FOREIGN KEY ("empresaId") REFERENCES "empresas"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'historias_clinicas_empresaId_fkey') THEN
    ALTER TABLE "historias_clinicas"
      ADD CONSTRAINT "historias_clinicas_empresaId_fkey"
      FOREIGN KEY ("empresaId") REFERENCES "empresas"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'obras_sociales_empresaId_fkey') THEN
    ALTER TABLE "obras_sociales"
      ADD CONSTRAINT "obras_sociales_empresaId_fkey"
      FOREIGN KEY ("empresaId") REFERENCES "empresas"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'pacientes_obras_sociales_empresaId_fkey') THEN
    ALTER TABLE "pacientes_obras_sociales"
      ADD CONSTRAINT "pacientes_obras_sociales_empresaId_fkey"
      FOREIGN KEY ("empresaId") REFERENCES "empresas"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'planes_empresaId_fkey') THEN
    ALTER TABLE "planes"
      ADD CONSTRAINT "planes_empresaId_fkey"
      FOREIGN KEY ("empresaId") REFERENCES "empresas"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'pagos_empresaId_fkey') THEN
    ALTER TABLE "pagos"
      ADD CONSTRAINT "pagos_empresaId_fkey"
      FOREIGN KEY ("empresaId") REFERENCES "empresas"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'gastos_empresaId_fkey') THEN
    ALTER TABLE "gastos"
      ADD CONSTRAINT "gastos_empresaId_fkey"
      FOREIGN KEY ("empresaId") REFERENCES "empresas"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'facturas_empresaId_fkey') THEN
    ALTER TABLE "facturas"
      ADD CONSTRAINT "facturas_empresaId_fkey"
      FOREIGN KEY ("empresaId") REFERENCES "empresas"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'users_empresaId_email_key') THEN
    CREATE UNIQUE INDEX "users_empresaId_email_key" ON "users"("empresaId", "email");
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'pacientes_empresaId_dni_key') THEN
    CREATE UNIQUE INDEX "pacientes_empresaId_dni_key" ON "pacientes"("empresaId", "dni");
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'obras_sociales_empresaId_nombre_key') THEN
    CREATE UNIQUE INDEX "obras_sociales_empresaId_nombre_key" ON "obras_sociales"("empresaId", "nombre");
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'obras_sociales_empresaId_codigo_key') THEN
    CREATE UNIQUE INDEX "obras_sociales_empresaId_codigo_key" ON "obras_sociales"("empresaId", "codigo");
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'pacientes_obras_sociales_empresaId_pacienteId_obraSocialId_key') THEN
    CREATE UNIQUE INDEX "pacientes_obras_sociales_empresaId_pacienteId_obraSocialId_key" ON "pacientes_obras_sociales"("empresaId", "pacienteId", "obraSocialId");
  END IF;
END $$;
