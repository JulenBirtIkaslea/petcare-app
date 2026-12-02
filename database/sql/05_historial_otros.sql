-- Actualización manual para instalaciones que ya tienen el historial pero no el tipo Otros.
-- No ejecutar si se ha creado la base con 01_crear_esquema.sql actualizado.
BEGIN;
CREATE TABLE otros (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    mascota_id bigint NOT NULL REFERENCES mascotas(id),
    fecha_otros date NOT NULL,
    comentario text NOT NULL CHECK (length(btrim(comentario)) > 0),
    creado_por_id bigint NOT NULL REFERENCES usuarios(id),
    actualizado_por_id bigint REFERENCES usuarios(id), eliminado_por_id bigint REFERENCES usuarios(id),
    creado_en timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    actualizado_en timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP, eliminado_en timestamptz
);
CREATE INDEX otros_cronologia ON otros(mascota_id, fecha_otros);
CREATE TRIGGER fecha_otros_valida BEFORE INSERT OR UPDATE ON otros FOR EACH ROW EXECUTE FUNCTION validar_fecha_sanitaria('fecha_otros');
CREATE TRIGGER actualizar_marca_otros BEFORE UPDATE ON otros FOR EACH ROW EXECUTE FUNCTION actualizar_marca_temporal();
COMMIT;
