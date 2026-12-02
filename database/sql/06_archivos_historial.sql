-- Actualización manual para instalaciones que ya tienen el historial pero no adjuntos.
-- No ejecutar si se ha creado la base con 01_crear_esquema.sql actualizado.
BEGIN;
CREATE TABLE archivos_historial (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    mascota_id bigint NOT NULL REFERENCES mascotas(id),
    fecha_archivo date NOT NULL,
    comentario text,
    nombre_archivo varchar(255) NOT NULL,
    tipo_mime varchar(100) NOT NULL CHECK (tipo_mime IN ('image/jpeg','image/png','image/webp','application/pdf')),
    tamano_bytes bigint NOT NULL CHECK (tamano_bytes > 0 AND tamano_bytes <= 10485760),
    ruta_archivo text NOT NULL,
    creado_por_id bigint NOT NULL REFERENCES usuarios(id),
    actualizado_por_id bigint REFERENCES usuarios(id), eliminado_por_id bigint REFERENCES usuarios(id),
    creado_en timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    actualizado_en timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP, eliminado_en timestamptz
);
CREATE INDEX archivos_historial_cronologia ON archivos_historial(mascota_id, fecha_archivo);
CREATE TRIGGER fecha_archivo_historial_valida BEFORE INSERT OR UPDATE ON archivos_historial FOR EACH ROW EXECUTE FUNCTION validar_fecha_sanitaria('fecha_archivo');
CREATE TRIGGER actualizar_marca_archivos_historial BEFORE UPDATE ON archivos_historial FOR EACH ROW EXECUTE FUNCTION actualizar_marca_temporal();
COMMIT;
