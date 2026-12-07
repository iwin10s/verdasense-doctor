-- storage.objects policies, extracted unchanged from the live
-- `storage` schema dump by scripts/access/prepare.mjs. Do not edit by hand.

CREATE POLICY "app files: doctors read" ON "storage"."objects" FOR SELECT TO "authenticated" USING ((("bucket_id" = ANY (ARRAY['wound-images'::"text", 'profile-picture'::"text"])) AND "public"."is_doctor"()));

CREATE POLICY "app files: read own folder" ON "storage"."objects" FOR SELECT TO "authenticated" USING ((("bucket_id" = ANY (ARRAY['wound-images'::"text", 'profile-picture'::"text"])) AND (("storage"."foldername"("name"))[1] = (( SELECT "auth"."uid"() AS "uid"))::"text")));

CREATE POLICY "app files: update own folder" ON "storage"."objects" FOR UPDATE TO "authenticated" USING ((("bucket_id" = ANY (ARRAY['wound-images'::"text", 'profile-picture'::"text"])) AND (("storage"."foldername"("name"))[1] = (( SELECT "auth"."uid"() AS "uid"))::"text"))) WITH CHECK ((("bucket_id" = ANY (ARRAY['wound-images'::"text", 'profile-picture'::"text"])) AND (("storage"."foldername"("name"))[1] = (( SELECT "auth"."uid"() AS "uid"))::"text")));

CREATE POLICY "app files: upload own folder" ON "storage"."objects" FOR INSERT TO "authenticated" WITH CHECK ((("bucket_id" = ANY (ARRAY['wound-images'::"text", 'profile-picture'::"text"])) AND (("storage"."foldername"("name"))[1] = (( SELECT "auth"."uid"() AS "uid"))::"text")));
