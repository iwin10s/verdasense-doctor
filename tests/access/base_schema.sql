


SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;


CREATE SCHEMA IF NOT EXISTS "public";


ALTER SCHEMA "public" OWNER TO "pg_database_owner";


COMMENT ON SCHEMA "public" IS 'standard public schema';



CREATE OR REPLACE FUNCTION "public"."doctor_notes_stamp_edit"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
begin
  new.updated_at = now();
  new.updated_by = (select auth.uid());
  return new;
end;
$$;


ALTER FUNCTION "public"."doctor_notes_stamp_edit"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."handle_new_user"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
begin
  insert into public.users (user_id, email, name)
  values (
    new.id,
    new.email,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'name'), ''), '')
  )
  on conflict do nothing;
  return new;
end;
$$;


ALTER FUNCTION "public"."handle_new_user"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."is_doctor"() RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
  select exists (
    select 1 from public.doctors d
    where d.user_id = (select auth.uid()) and d.active
  );
$$;


ALTER FUNCTION "public"."is_doctor"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."recommendation_snapshots_guard"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
begin
  if tg_op = 'UPDATE' and (new.id, new.assessment_id, new.retrieval_snapshot_id, new.user_id, new.assessment_hash,
                           new.trigger_kind, new.created_at)
        is distinct from (old.id, old.assessment_id, old.retrieval_snapshot_id, old.user_id, old.assessment_hash,
                          old.trigger_kind, old.created_at) then
    raise exception 'recommendation_snapshots: identity columns cannot change' using errcode = '23514';
  end if;
  if not exists (select 1 from public.retrieval_snapshots r
                 where r.id = new.retrieval_snapshot_id and r.assessment_id = new.assessment_id
                   and r.user_id = new.user_id and r.assessment_hash = new.assessment_hash) then
    raise exception 'recommendation_snapshots: must reference a retrieval snapshot of the same assessment version'
      using errcode = '23514';
  end if;
  return new;
end $$;


ALTER FUNCTION "public"."recommendation_snapshots_guard"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."retrieval_snapshots_guard"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
begin
  if tg_op = 'UPDATE' and (new.id, new.assessment_id, new.user_id, new.assessment_hash, new.kb_revision,
                           new.retrieval_config_id, new.created_at)
        is distinct from (old.id, old.assessment_id, old.user_id, old.assessment_hash, old.kb_revision,
                          old.retrieval_config_id, old.created_at) then
    raise exception 'retrieval_snapshots: identity columns cannot change' using errcode = '23514';
  end if;
  if not exists (select 1 from public.time_assessments a
                 where a.id = new.assessment_id and a.user_id = new.user_id) then
    raise exception 'retrieval_snapshots: user_id must own the assessment' using errcode = '23514';
  end if;
  return new;
end $$;


ALTER FUNCTION "public"."retrieval_snapshots_guard"() OWNER TO "postgres";

SET default_tablespace = '';

SET default_table_access_method = "heap";


CREATE TABLE IF NOT EXISTS "public"."appointments" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid",
    "date" "date" NOT NULL,
    "time" time without time zone NOT NULL,
    "patient_name" "text" NOT NULL,
    "phone" "text" NOT NULL,
    "google_event_id" "text",
    "status" "text" DEFAULT 'confirmed'::"text",
    "created_at" timestamp with time zone DEFAULT "now"(),
    "meet_link" "text",
    "appointment_type" "text" DEFAULT 'in_clinic'::"text" NOT NULL,
    "location" "text",
    CONSTRAINT "appointments_status_check" CHECK (("status" = ANY (ARRAY['confirmed'::"text", 'cancelled'::"text", 'completed'::"text"]))),
    CONSTRAINT "appointments_type_check" CHECK (("appointment_type" = ANY (ARRAY['in_clinic'::"text", 'video'::"text"])))
);


ALTER TABLE "public"."appointments" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."clinic_settings" (
    "id" boolean DEFAULT true NOT NULL,
    "name" "text" NOT NULL,
    "address" "text",
    "phone" "text",
    "maps_url" "text",
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "clinic_settings_id_check" CHECK ("id")
);


ALTER TABLE "public"."clinic_settings" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."doctor_notes" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "wound_id" "uuid" NOT NULL,
    "patient_id" "uuid" NOT NULL,
    "doctor_id" "uuid" NOT NULL,
    "body" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_by" "uuid",
    CONSTRAINT "doctor_notes_body_check" CHECK ((("char_length"(TRIM(BOTH FROM "body")) >= 1) AND ("char_length"(TRIM(BOTH FROM "body")) <= 2000)))
);


ALTER TABLE "public"."doctor_notes" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."doctors" (
    "user_id" "uuid" NOT NULL,
    "display_name" "text" NOT NULL,
    "specialty" "text",
    "active" boolean DEFAULT true NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "doctors_display_name_check" CHECK ((("char_length"(TRIM(BOTH FROM "display_name")) >= 1) AND ("char_length"(TRIM(BOTH FROM "display_name")) <= 100))),
    CONSTRAINT "doctors_specialty_check" CHECK ((("specialty" IS NULL) OR ("char_length"("specialty") <= 100)))
);


ALTER TABLE "public"."doctors" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."recommendation_snapshots" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "assessment_id" "uuid" NOT NULL,
    "retrieval_snapshot_id" "uuid" NOT NULL,
    "user_id" "uuid" NOT NULL,
    "assessment_hash" "text" NOT NULL,
    "trigger_kind" "text" NOT NULL,
    "status" "text" NOT NULL,
    "recommendation" "jsonb",
    "content_sha256" "text",
    "model" "text",
    "prompt_version" "text",
    "rules_version" "text",
    "validator_version" "text",
    "validation_problems" "jsonb" DEFAULT '[]'::"jsonb" NOT NULL,
    "input_tokens" integer,
    "output_tokens" integer,
    "generation_ms" double precision,
    "finish_reason" "text",
    "error_code" "text",
    "lease_token" "uuid",
    "lease_expires_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "completed_at" timestamp with time zone,
    CONSTRAINT "recommendation_snapshots_assessment_hash_check" CHECK (("assessment_hash" ~ '^[0-9a-f]{64}$'::"text")),
    CONSTRAINT "recommendation_snapshots_content_sha256_check" CHECK ((("content_sha256" IS NULL) OR ("content_sha256" ~ '^[0-9a-f]{64}$'::"text"))),
    CONSTRAINT "recommendation_snapshots_error_code_check" CHECK (("char_length"("error_code") <= 200)),
    CONSTRAINT "recommendation_snapshots_finish_reason_check" CHECK (("char_length"("finish_reason") <= 64)),
    CONSTRAINT "recommendation_snapshots_input_tokens_check" CHECK ((("input_tokens" IS NULL) OR ("input_tokens" >= 0))),
    CONSTRAINT "recommendation_snapshots_model_check" CHECK (("char_length"("model") <= 200)),
    CONSTRAINT "recommendation_snapshots_output_tokens_check" CHECK ((("output_tokens" IS NULL) OR ("output_tokens" >= 0))),
    CONSTRAINT "recommendation_snapshots_prompt_version_check" CHECK (("char_length"("prompt_version") <= 200)),
    CONSTRAINT "recommendation_snapshots_ready_complete" CHECK ((("status" <> 'ready'::"text") OR (("recommendation" IS NOT NULL) AND ("content_sha256" IS NOT NULL) AND ("model" IS NOT NULL) AND ("prompt_version" IS NOT NULL) AND ("rules_version" IS NOT NULL) AND ("validator_version" IS NOT NULL) AND ("completed_at" IS NOT NULL)))),
    CONSTRAINT "recommendation_snapshots_recommendation_check" CHECK ((("recommendation" IS NULL) OR ("jsonb_typeof"("recommendation") = 'object'::"text"))),
    CONSTRAINT "recommendation_snapshots_rules_version_check" CHECK (("char_length"("rules_version") <= 200)),
    CONSTRAINT "recommendation_snapshots_size" CHECK (("octet_length"(COALESCE(("recommendation")::"text", ''::"text")) <= 65536)),
    CONSTRAINT "recommendation_snapshots_status_check" CHECK (("status" = ANY (ARRAY['pending'::"text", 'ready'::"text", 'safety_blocked'::"text", 'failed'::"text", 'interrupted'::"text", 'stale'::"text", 'review_needed'::"text"]))),
    CONSTRAINT "recommendation_snapshots_trigger_kind_check" CHECK (("trigger_kind" = ANY (ARRAY['initial'::"text", 'regenerate'::"text"]))),
    CONSTRAINT "recommendation_snapshots_validation_problems_check" CHECK (("jsonb_typeof"("validation_problems") = 'array'::"text")),
    CONSTRAINT "recommendation_snapshots_validator_version_check" CHECK (("char_length"("validator_version") <= 200))
);


ALTER TABLE "public"."recommendation_snapshots" OWNER TO "postgres";


COMMENT ON TABLE "public"."recommendation_snapshots" IS 'P4-C: generation attempts for one saved assessment version; status ready = output that passed the backend validator (not clinical validation). Backend-written only.';



CREATE TABLE IF NOT EXISTS "public"."retrieval_snapshots" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "assessment_id" "uuid" NOT NULL,
    "user_id" "uuid" NOT NULL,
    "assessment_hash" "text" NOT NULL,
    "fingerprint_version" "text" NOT NULL,
    "kb_release_id" "text" NOT NULL,
    "kb_revision" "text" NOT NULL,
    "retrieval_config_id" "text" NOT NULL,
    "status" "text" NOT NULL,
    "selected_parent_ids" "jsonb",
    "delivered_parent_ids" "jsonb",
    "evidence" "jsonb",
    "provenance" "jsonb",
    "context_tokens" integer,
    "context_sha256" "text",
    "error_code" "text",
    "lease_token" "uuid",
    "lease_expires_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "completed_at" timestamp with time zone,
    CONSTRAINT "retrieval_snapshots_assessment_hash_check" CHECK (("assessment_hash" ~ '^[0-9a-f]{64}$'::"text")),
    CONSTRAINT "retrieval_snapshots_context_sha256_check" CHECK ((("context_sha256" IS NULL) OR ("context_sha256" ~ '^[0-9a-f]{64}$'::"text"))),
    CONSTRAINT "retrieval_snapshots_context_tokens_check" CHECK ((("context_tokens" IS NULL) OR ("context_tokens" >= 0))),
    CONSTRAINT "retrieval_snapshots_delivered_parent_ids_check" CHECK ((("delivered_parent_ids" IS NULL) OR ("jsonb_typeof"("delivered_parent_ids") = 'array'::"text"))),
    CONSTRAINT "retrieval_snapshots_error_code_check" CHECK (("char_length"("error_code") <= 200)),
    CONSTRAINT "retrieval_snapshots_evidence_check" CHECK ((("evidence" IS NULL) OR ("jsonb_typeof"("evidence") = 'array'::"text"))),
    CONSTRAINT "retrieval_snapshots_fingerprint_version_check" CHECK (("char_length"("fingerprint_version") <= 64)),
    CONSTRAINT "retrieval_snapshots_kb_release_id_check" CHECK (("char_length"("kb_release_id") <= 200)),
    CONSTRAINT "retrieval_snapshots_kb_revision_check" CHECK (("char_length"("kb_revision") <= 200)),
    CONSTRAINT "retrieval_snapshots_provenance_check" CHECK ((("provenance" IS NULL) OR ("jsonb_typeof"("provenance") = 'object'::"text"))),
    CONSTRAINT "retrieval_snapshots_ready_complete" CHECK ((("status" <> 'ready'::"text") OR (("selected_parent_ids" IS NOT NULL) AND ("delivered_parent_ids" IS NOT NULL) AND ("evidence" IS NOT NULL) AND ("provenance" IS NOT NULL) AND ("context_tokens" IS NOT NULL) AND ("context_sha256" IS NOT NULL) AND ("completed_at" IS NOT NULL)))),
    CONSTRAINT "retrieval_snapshots_retrieval_config_id_check" CHECK (("char_length"("retrieval_config_id") <= 200)),
    CONSTRAINT "retrieval_snapshots_selected_parent_ids_check" CHECK ((("selected_parent_ids" IS NULL) OR ("jsonb_typeof"("selected_parent_ids") = 'array'::"text"))),
    CONSTRAINT "retrieval_snapshots_size" CHECK ((("octet_length"(COALESCE(("evidence")::"text", ''::"text")) + "octet_length"(COALESCE(("provenance")::"text", ''::"text"))) <= 65536)),
    CONSTRAINT "retrieval_snapshots_status_check" CHECK (("status" = ANY (ARRAY['pending'::"text", 'ready'::"text", 'failed'::"text", 'invalid'::"text"])))
);


ALTER TABLE "public"."retrieval_snapshots" OWNER TO "postgres";


COMMENT ON TABLE "public"."retrieval_snapshots" IS 'P4-C: cached frozen RET-C1 result (IDs, citation metadata, context hash; no KB text) for one saved assessment version. Backend-written only.';



CREATE TABLE IF NOT EXISTS "public"."time_assessments" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid" DEFAULT "auth"."uid"() NOT NULL,
    "wound_id" "uuid" NOT NULL,
    "necrotic_pct" double precision NOT NULL,
    "slough_pct" double precision NOT NULL,
    "granulation_pct" double precision NOT NULL,
    "infection" "text" NOT NULL,
    "moisture" "text" NOT NULL,
    "edge" "text" NOT NULL,
    "notes" "text" DEFAULT ''::"text" NOT NULL,
    "field_provenance" "jsonb" NOT NULL,
    "cv_request_id" "text",
    "detect_request_id" "text",
    "box_origin" "text",
    "cv_summary" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "time_assessments_box_origin_check" CHECK (("box_origin" = ANY (ARRAY['yolo_confirmed'::"text", 'user_drawn'::"text"]))),
    CONSTRAINT "time_assessments_cv_request_id_check" CHECK (("char_length"("cv_request_id") <= 128)),
    CONSTRAINT "time_assessments_cv_summary_check" CHECK (("jsonb_typeof"("cv_summary") = 'object'::"text")),
    CONSTRAINT "time_assessments_detect_request_id_check" CHECK (("char_length"("detect_request_id") <= 128)),
    CONSTRAINT "time_assessments_edge_check" CHECK (("edge" = ANY (ARRAY['Advancing'::"text", 'Non-advancing'::"text", 'Rolled/undermined'::"text"]))),
    CONSTRAINT "time_assessments_granulation_pct_check" CHECK ((("granulation_pct" >= (0)::double precision) AND ("granulation_pct" <= (100)::double precision))),
    CONSTRAINT "time_assessments_infection_check" CHECK (("infection" = ANY (ARRAY['Not infected'::"text", 'Locally infected'::"text"]))),
    CONSTRAINT "time_assessments_moisture_check" CHECK (("moisture" = ANY (ARRAY['Low'::"text", 'Moderate'::"text", 'High'::"text"]))),
    CONSTRAINT "time_assessments_necrotic_pct_check" CHECK ((("necrotic_pct" >= (0)::double precision) AND ("necrotic_pct" <= (100)::double precision))),
    CONSTRAINT "time_assessments_notes_check" CHECK (("char_length"("notes") <= 8000)),
    CONSTRAINT "time_assessments_provenance_shape" CHECK ((("jsonb_typeof"("field_provenance") = 'object'::"text") AND ("field_provenance" ?& ARRAY['necrotic_pct'::"text", 'slough_pct'::"text", 'granulation_pct'::"text", 'infection'::"text", 'moisture'::"text", 'edge'::"text", 'notes'::"text"]) AND (NOT "jsonb_path_exists"("field_provenance", '$.*?(!((@."source" == "model_confirmed" || @."source" == "manual_correction") || @."source" == "manual_entry"))'::"jsonpath")) AND (COALESCE((("field_provenance" -> 'necrotic_pct'::"text") ->> 'source'::"text"), ''::"text") = ANY (ARRAY['model_confirmed'::"text", 'manual_correction'::"text", 'manual_entry'::"text"])) AND (COALESCE((("field_provenance" -> 'slough_pct'::"text") ->> 'source'::"text"), ''::"text") = ANY (ARRAY['model_confirmed'::"text", 'manual_correction'::"text", 'manual_entry'::"text"])) AND (COALESCE((("field_provenance" -> 'granulation_pct'::"text") ->> 'source'::"text"), ''::"text") = ANY (ARRAY['model_confirmed'::"text", 'manual_correction'::"text", 'manual_entry'::"text"])) AND (COALESCE((("field_provenance" -> 'infection'::"text") ->> 'source'::"text"), ''::"text") = ANY (ARRAY['model_confirmed'::"text", 'manual_correction'::"text", 'manual_entry'::"text"])) AND (COALESCE((("field_provenance" -> 'moisture'::"text") ->> 'source'::"text"), ''::"text") = ANY (ARRAY['model_confirmed'::"text", 'manual_correction'::"text", 'manual_entry'::"text"])) AND (COALESCE((("field_provenance" -> 'edge'::"text") ->> 'source'::"text"), ''::"text") = ANY (ARRAY['model_confirmed'::"text", 'manual_correction'::"text", 'manual_entry'::"text"])) AND (COALESCE((("field_provenance" -> 'notes'::"text") ->> 'source'::"text"), ''::"text") = ANY (ARRAY['model_confirmed'::"text", 'manual_correction'::"text", 'manual_entry'::"text"])))),
    CONSTRAINT "time_assessments_slough_pct_check" CHECK ((("slough_pct" >= (0)::double precision) AND ("slough_pct" <= (100)::double precision))),
    CONSTRAINT "time_assessments_tissue_total_100" CHECK (("abs"(((("necrotic_pct" + "slough_pct") + "granulation_pct") - (100)::double precision)) <= (0.00000001)::double precision))
);


ALTER TABLE "public"."time_assessments" OWNER TO "postgres";


COMMENT ON TABLE "public"."time_assessments" IS 'P2-C: user-confirmed seven-field T.I.M.E. assessment of one wound check. AI values are suggestions the user confirmed or corrected; not a clinical diagnosis.';



CREATE TABLE IF NOT EXISTS "public"."users" (
    "user_id" "uuid" NOT NULL,
    "email" "text" NOT NULL,
    "name" "text",
    "created_at" timestamp with time zone DEFAULT "now"(),
    "date_of_birth" "date",
    "clinic_location" "text",
    "profile_image_url" "text",
    "phone_number" "text",
    "clinic_name" "text",
    "clinic_phone" "text"
);


ALTER TABLE "public"."users" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."wound_comparisons" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "wound_a_image_name" "text" NOT NULL,
    "wound_b_image_name" "text" NOT NULL,
    "previous_date" timestamp with time zone,
    "current_date" timestamp with time zone,
    "size_change_pct" double precision NOT NULL,
    "overlay_path" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."wound_comparisons" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."wounds" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "user_id" "uuid",
    "image_url" "text" NOT NULL,
    "bounding_boxes" "jsonb",
    "created_at" timestamp with time zone DEFAULT "now"(),
    "pixelsPerCm" double precision,
    "granulation_pct" double precision,
    "slough_pct" double precision,
    "necrotic_pct" double precision,
    "wound_area_cm2" double precision,
    "wound_area_px" bigint,
    "ime_results" "jsonb",
    "wound_type" "text",
    "tissue_composition" "jsonb"
);


ALTER TABLE "public"."wounds" OWNER TO "postgres";


ALTER TABLE ONLY "public"."appointments"
    ADD CONSTRAINT "appointments_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."clinic_settings"
    ADD CONSTRAINT "clinic_settings_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."doctor_notes"
    ADD CONSTRAINT "doctor_notes_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."doctor_notes"
    ADD CONSTRAINT "doctor_notes_wound_id_key" UNIQUE ("wound_id");



ALTER TABLE ONLY "public"."doctors"
    ADD CONSTRAINT "doctors_pkey" PRIMARY KEY ("user_id");



ALTER TABLE ONLY "public"."recommendation_snapshots"
    ADD CONSTRAINT "recommendation_snapshots_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."retrieval_snapshots"
    ADD CONSTRAINT "retrieval_snapshots_key" UNIQUE ("assessment_id", "assessment_hash", "kb_revision", "retrieval_config_id");



ALTER TABLE ONLY "public"."retrieval_snapshots"
    ADD CONSTRAINT "retrieval_snapshots_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."time_assessments"
    ADD CONSTRAINT "time_assessments_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."time_assessments"
    ADD CONSTRAINT "time_assessments_wound_id_key" UNIQUE ("wound_id");



ALTER TABLE ONLY "public"."users"
    ADD CONSTRAINT "users_email_key" UNIQUE ("email");



ALTER TABLE ONLY "public"."users"
    ADD CONSTRAINT "users_pkey" PRIMARY KEY ("user_id");



ALTER TABLE ONLY "public"."wound_comparisons"
    ADD CONSTRAINT "wound_comparisons_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."wounds"
    ADD CONSTRAINT "wounds_pkey" PRIMARY KEY ("id");



CREATE UNIQUE INDEX "appointments_one_confirmed_per_slot" ON "public"."appointments" USING "btree" ("date", "time") WHERE ("status" = 'confirmed'::"text");



CREATE INDEX "doctor_notes_patient_idx" ON "public"."doctor_notes" USING "btree" ("patient_id", "created_at" DESC);



CREATE INDEX "idx_wound_comparisons_user_created" ON "public"."wound_comparisons" USING "btree" ("user_id", "created_at" DESC);



CREATE INDEX "recommendation_snapshots_latest" ON "public"."recommendation_snapshots" USING "btree" ("assessment_id", "created_at" DESC);



CREATE UNIQUE INDEX "recommendation_snapshots_one_pending" ON "public"."recommendation_snapshots" USING "btree" ("assessment_id") WHERE ("status" = 'pending'::"text");



CREATE INDEX "recommendation_snapshots_retrieval" ON "public"."recommendation_snapshots" USING "btree" ("retrieval_snapshot_id");



CREATE INDEX "recommendation_snapshots_user_created" ON "public"."recommendation_snapshots" USING "btree" ("user_id", "created_at");



CREATE INDEX "retrieval_snapshots_user" ON "public"."retrieval_snapshots" USING "btree" ("user_id");



CREATE INDEX "time_assessments_user_id_idx" ON "public"."time_assessments" USING "btree" ("user_id");



CREATE OR REPLACE TRIGGER "doctor_notes_stamp_edit" BEFORE UPDATE ON "public"."doctor_notes" FOR EACH ROW EXECUTE FUNCTION "public"."doctor_notes_stamp_edit"();



CREATE OR REPLACE TRIGGER "recommendation_snapshots_guard" BEFORE INSERT OR UPDATE ON "public"."recommendation_snapshots" FOR EACH ROW EXECUTE FUNCTION "public"."recommendation_snapshots_guard"();



CREATE OR REPLACE TRIGGER "retrieval_snapshots_guard" BEFORE INSERT OR UPDATE ON "public"."retrieval_snapshots" FOR EACH ROW EXECUTE FUNCTION "public"."retrieval_snapshots_guard"();



ALTER TABLE ONLY "public"."appointments"
    ADD CONSTRAINT "appointments_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."doctor_notes"
    ADD CONSTRAINT "doctor_notes_doctor_id_fkey" FOREIGN KEY ("doctor_id") REFERENCES "public"."doctors"("user_id");



ALTER TABLE ONLY "public"."doctor_notes"
    ADD CONSTRAINT "doctor_notes_patient_id_fkey" FOREIGN KEY ("patient_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."doctor_notes"
    ADD CONSTRAINT "doctor_notes_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "public"."doctors"("user_id");



ALTER TABLE ONLY "public"."doctor_notes"
    ADD CONSTRAINT "doctor_notes_wound_id_fkey" FOREIGN KEY ("wound_id") REFERENCES "public"."wounds"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."doctors"
    ADD CONSTRAINT "doctors_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."recommendation_snapshots"
    ADD CONSTRAINT "recommendation_snapshots_assessment_id_fkey" FOREIGN KEY ("assessment_id") REFERENCES "public"."time_assessments"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."recommendation_snapshots"
    ADD CONSTRAINT "recommendation_snapshots_retrieval_snapshot_id_fkey" FOREIGN KEY ("retrieval_snapshot_id") REFERENCES "public"."retrieval_snapshots"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."recommendation_snapshots"
    ADD CONSTRAINT "recommendation_snapshots_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."retrieval_snapshots"
    ADD CONSTRAINT "retrieval_snapshots_assessment_id_fkey" FOREIGN KEY ("assessment_id") REFERENCES "public"."time_assessments"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."retrieval_snapshots"
    ADD CONSTRAINT "retrieval_snapshots_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."time_assessments"
    ADD CONSTRAINT "time_assessments_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."time_assessments"
    ADD CONSTRAINT "time_assessments_wound_id_fkey" FOREIGN KEY ("wound_id") REFERENCES "public"."wounds"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."users"
    ADD CONSTRAINT "users_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."wounds"
    ADD CONSTRAINT "wounds_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("user_id") ON DELETE CASCADE;



ALTER TABLE "public"."appointments" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "appointments: doctors read" ON "public"."appointments" FOR SELECT TO "authenticated" USING ("public"."is_doctor"());



CREATE POLICY "appointments: read own" ON "public"."appointments" FOR SELECT TO "authenticated" USING (("user_id" = ( SELECT "auth"."uid"() AS "uid")));



ALTER TABLE "public"."clinic_settings" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "clinic_settings: read" ON "public"."clinic_settings" FOR SELECT TO "authenticated" USING (true);



ALTER TABLE "public"."doctor_notes" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "doctor_notes: doctors edit" ON "public"."doctor_notes" FOR UPDATE TO "authenticated" USING ("public"."is_doctor"()) WITH CHECK ("public"."is_doctor"());



CREATE POLICY "doctor_notes: doctors insert own" ON "public"."doctor_notes" FOR INSERT TO "authenticated" WITH CHECK (("public"."is_doctor"() AND ("doctor_id" = ( SELECT "auth"."uid"() AS "uid")) AND (EXISTS ( SELECT 1
   FROM "public"."wounds" "w"
  WHERE (("w"."id" = "doctor_notes"."wound_id") AND ("w"."user_id" = "doctor_notes"."patient_id"))))));



CREATE POLICY "doctor_notes: doctors read" ON "public"."doctor_notes" FOR SELECT TO "authenticated" USING ("public"."is_doctor"());



CREATE POLICY "doctor_notes: patient reads own" ON "public"."doctor_notes" FOR SELECT TO "authenticated" USING (("patient_id" = ( SELECT "auth"."uid"() AS "uid")));



ALTER TABLE "public"."doctors" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "doctors: read" ON "public"."doctors" FOR SELECT TO "authenticated" USING (true);



ALTER TABLE "public"."recommendation_snapshots" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "recommendation_snapshots: doctors read" ON "public"."recommendation_snapshots" FOR SELECT TO "authenticated" USING ("public"."is_doctor"());



CREATE POLICY "recommendation_snapshots: read own" ON "public"."recommendation_snapshots" FOR SELECT TO "authenticated" USING (("user_id" = ( SELECT "auth"."uid"() AS "uid")));



ALTER TABLE "public"."retrieval_snapshots" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "retrieval_snapshots: doctors read" ON "public"."retrieval_snapshots" FOR SELECT TO "authenticated" USING ("public"."is_doctor"());



CREATE POLICY "retrieval_snapshots: read own" ON "public"."retrieval_snapshots" FOR SELECT TO "authenticated" USING (("user_id" = ( SELECT "auth"."uid"() AS "uid")));



ALTER TABLE "public"."time_assessments" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "time_assessments: doctors read" ON "public"."time_assessments" FOR SELECT TO "authenticated" USING ("public"."is_doctor"());



CREATE POLICY "time_assessments: insert own for own check" ON "public"."time_assessments" FOR INSERT TO "authenticated" WITH CHECK ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND (EXISTS ( SELECT 1
   FROM "public"."wounds" "w"
  WHERE (("w"."id" = "time_assessments"."wound_id") AND ("w"."user_id" = ( SELECT "auth"."uid"() AS "uid")))))));



CREATE POLICY "time_assessments: read own" ON "public"."time_assessments" FOR SELECT TO "authenticated" USING (("user_id" = ( SELECT "auth"."uid"() AS "uid")));



ALTER TABLE "public"."users" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "users: doctors read" ON "public"."users" FOR SELECT TO "authenticated" USING ("public"."is_doctor"());



CREATE POLICY "users: insert own" ON "public"."users" FOR INSERT TO "authenticated" WITH CHECK (("user_id" = ( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "users: read own" ON "public"."users" FOR SELECT TO "authenticated" USING (("user_id" = ( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "users: update own" ON "public"."users" FOR UPDATE TO "authenticated" USING (("user_id" = ( SELECT "auth"."uid"() AS "uid"))) WITH CHECK (("user_id" = ( SELECT "auth"."uid"() AS "uid")));



ALTER TABLE "public"."wound_comparisons" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "wound_comparisons: insert own" ON "public"."wound_comparisons" FOR INSERT TO "authenticated" WITH CHECK (("user_id" = ( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "wound_comparisons: read own" ON "public"."wound_comparisons" FOR SELECT TO "authenticated" USING (("user_id" = ( SELECT "auth"."uid"() AS "uid")));



ALTER TABLE "public"."wounds" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "wounds: doctors read" ON "public"."wounds" FOR SELECT TO "authenticated" USING ("public"."is_doctor"());



CREATE POLICY "wounds: insert own" ON "public"."wounds" FOR INSERT TO "authenticated" WITH CHECK (("user_id" = ( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "wounds: read own" ON "public"."wounds" FOR SELECT TO "authenticated" USING (("user_id" = ( SELECT "auth"."uid"() AS "uid")));



GRANT USAGE ON SCHEMA "public" TO "postgres";
GRANT USAGE ON SCHEMA "public" TO "anon";
GRANT USAGE ON SCHEMA "public" TO "authenticated";
GRANT USAGE ON SCHEMA "public" TO "service_role";



GRANT ALL ON FUNCTION "public"."doctor_notes_stamp_edit"() TO "anon";
GRANT ALL ON FUNCTION "public"."doctor_notes_stamp_edit"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."doctor_notes_stamp_edit"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."handle_new_user"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."handle_new_user"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."is_doctor"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."is_doctor"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."is_doctor"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."recommendation_snapshots_guard"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."recommendation_snapshots_guard"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."retrieval_snapshots_guard"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."retrieval_snapshots_guard"() TO "service_role";



GRANT SELECT,INSERT,DELETE,MAINTAIN ON TABLE "public"."appointments" TO "anon";
GRANT SELECT,INSERT,DELETE,MAINTAIN ON TABLE "public"."appointments" TO "authenticated";
GRANT ALL ON TABLE "public"."appointments" TO "service_role";



GRANT ALL ON TABLE "public"."clinic_settings" TO "service_role";
GRANT SELECT ON TABLE "public"."clinic_settings" TO "authenticated";



GRANT ALL ON TABLE "public"."doctor_notes" TO "service_role";
GRANT SELECT ON TABLE "public"."doctor_notes" TO "authenticated";



GRANT INSERT("wound_id") ON TABLE "public"."doctor_notes" TO "authenticated";



GRANT INSERT("patient_id") ON TABLE "public"."doctor_notes" TO "authenticated";



GRANT INSERT("doctor_id") ON TABLE "public"."doctor_notes" TO "authenticated";



GRANT INSERT("body"),UPDATE("body") ON TABLE "public"."doctor_notes" TO "authenticated";



GRANT ALL ON TABLE "public"."doctors" TO "service_role";



GRANT SELECT("user_id") ON TABLE "public"."doctors" TO "authenticated";



GRANT SELECT("display_name") ON TABLE "public"."doctors" TO "authenticated";



GRANT SELECT("specialty") ON TABLE "public"."doctors" TO "authenticated";



GRANT SELECT("active") ON TABLE "public"."doctors" TO "authenticated";



GRANT SELECT ON TABLE "public"."recommendation_snapshots" TO "authenticated";
GRANT SELECT,INSERT,UPDATE ON TABLE "public"."recommendation_snapshots" TO "service_role";



GRANT SELECT ON TABLE "public"."retrieval_snapshots" TO "authenticated";
GRANT SELECT,INSERT,UPDATE ON TABLE "public"."retrieval_snapshots" TO "service_role";



GRANT ALL ON TABLE "public"."time_assessments" TO "service_role";
GRANT SELECT,INSERT ON TABLE "public"."time_assessments" TO "authenticated";



GRANT SELECT,INSERT,DELETE,MAINTAIN,UPDATE ON TABLE "public"."users" TO "anon";
GRANT SELECT,INSERT,DELETE,MAINTAIN,UPDATE ON TABLE "public"."users" TO "authenticated";
GRANT ALL ON TABLE "public"."users" TO "service_role";



GRANT SELECT,INSERT,DELETE,MAINTAIN,UPDATE ON TABLE "public"."wound_comparisons" TO "anon";
GRANT SELECT,INSERT,DELETE,MAINTAIN,UPDATE ON TABLE "public"."wound_comparisons" TO "authenticated";
GRANT ALL ON TABLE "public"."wound_comparisons" TO "service_role";



GRANT SELECT,INSERT,DELETE,MAINTAIN,UPDATE ON TABLE "public"."wounds" TO "anon";
GRANT SELECT,INSERT,DELETE,MAINTAIN,UPDATE ON TABLE "public"."wounds" TO "authenticated";
GRANT ALL ON TABLE "public"."wounds" TO "service_role";



ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "service_role";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "service_role";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "service_role";







